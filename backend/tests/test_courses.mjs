import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { closePool, query } from '../src/config/db.js';
import { hashPassword } from '../src/utils/password.js';

const server = http.createServer(app);

const extractCookie = (res) => {
  const cookies = res.headers.getSetCookie();
  return cookies?.[0]?.split(';')[0] || null;
};

const run = async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;

  const testEmails = [
    'prof1.course@test.joineazy.local',
    'prof2.course@test.joineazy.local',
    's1.course@test.joineazy.local',
    's2.course@test.joineazy.local',
    's3.course@test.joineazy.local',
  ];

  const createdAssignmentIds = [];
  const createdGroupIds = [];
  const createdCourseIds = [];

  try {
    // Pre-cleanup
    await query(
      'DELETE FROM assignments WHERE created_by IN (SELECT id FROM users WHERE email = ANY($1))',
      [testEmails]
    );
    await query(
      'DELETE FROM courses WHERE professor_id IN (SELECT id FROM users WHERE email = ANY($1))',
      [testEmails]
    );
    await query(
      'DELETE FROM groups WHERE created_by IN (SELECT id FROM users WHERE email = ANY($1))',
      [testEmails]
    );
    await query('DELETE FROM users WHERE email = ANY($1)', [testEmails]);

    const adminHash = await hashPassword('AdminPass123');
    const loginAdmin = async (name, email) => {
      await query(
        `INSERT INTO users (name, email, student_code, password_hash, role)
         VALUES ($1, $2, NULL, $3, 'admin')`,
        [name, email, adminHash]
      );
      const res = await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'AdminPass123' }),
      });
      assert.equal(res.status, 200);
      return extractCookie(res);
    };

    const prof1Cookie = await loginAdmin('Prof One', testEmails[0]);
    const prof2Cookie = await loginAdmin('Prof Two', testEmails[1]);

    const registerAndLogin = async (name, email, student_code) => {
      const reg = await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, student_code, password: 'Password123' }),
      });
      assert.equal(reg.status, 201);
      const regData = await reg.json();
      const loginRes = await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Password123' }),
      });
      assert.equal(loginRes.status, 200);
      return { user: regData.user, cookie: extractCookie(loginRes) };
    };

    const s1 = await registerAndLogin('Course S1', testEmails[2], 'CRS101');
    const s2 = await registerAndLogin('Course S2', testEmails[3], 'CRS102');
    const s3 = await registerAndLogin('Course S3', testEmails[4], 'CRS103');

    // 1. Course creation + validation + duplicate code check
    let res = await fetch(`${base}/courses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: prof1Cookie },
      body: JSON.stringify({
        code: 'cs-301',
        title: 'Distributed Systems',
        description: 'Core consensus and replication',
      }),
    });
    assert.equal(res.status, 201);
    const course = (await res.json()).course;
    createdCourseIds.push(course.id);
    assert.equal(course.code, 'CS-301');

    // Duplicate code rejected (409)
    res = await fetch(`${base}/courses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: prof1Cookie },
      body: JSON.stringify({ code: 'CS-301', title: 'Duplicate' }),
    });
    assert.equal(res.status, 409);

    // Student cannot create course (403)
    res = await fetch(`${base}/courses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
      body: JSON.stringify({ code: 'CS-999', title: 'Unauthorized' }),
    });
    assert.equal(res.status, 403);
    console.log('PASS 1: Course creation, normalization, duplicate check (409), and role check (403)');

    // 2. Enrollment by email and student_code + duplicate & non-student rejection
    res = await fetch(`${base}/courses/${course.id}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: prof1Cookie },
      body: JSON.stringify({ email: s1.user.email }),
    });
    assert.equal(res.status, 201);

    res = await fetch(`${base}/courses/${course.id}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: prof1Cookie },
      body: JSON.stringify({ student_code: 'crs102' }),
    });
    assert.equal(res.status, 201);

    // Duplicate enrollment rejected (409)
    res = await fetch(`${base}/courses/${course.id}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: prof1Cookie },
      body: JSON.stringify({ email: s1.user.email }),
    });
    assert.equal(res.status, 409);

    // Non-student (admin) enrollment rejected (400)
    res = await fetch(`${base}/courses/${course.id}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: prof1Cookie },
      body: JSON.stringify({ email: testEmails[1] }),
    });
    assert.equal(res.status, 400);

    res = await fetch(`${base}/courses/${course.id}/students`, {
      headers: { Cookie: prof1Cookie },
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).students.length, 2);
    console.log('PASS 2: Student enrollment by email/student_code, duplicate (409), and non-student rejection (400)');

    // 3. Professor ownership & student isolation
    res = await fetch(`${base}/courses/${course.id}`, { headers: { Cookie: prof2Cookie } });
    assert.equal(res.status, 403);
    res = await fetch(`${base}/courses/${course.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: prof2Cookie },
      body: JSON.stringify({ title: 'Hijacked' }),
    });
    assert.equal(res.status, 403);
    res = await fetch(`${base}/courses/${course.id}`, { headers: { Cookie: s3.cookie } });
    assert.equal(res.status, 403);
    res = await fetch(`${base}/courses/${course.id}/students`, { headers: { Cookie: s1.cookie } });
    assert.equal(res.status, 403);
    console.log('PASS 3: Professor ownership and unenrolled student isolation enforced (403)');

    // 4. Course assignments & visibility
    const dueFuture = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    // Prof2 cannot attach assignment to Prof1's course (403)
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: prof2Cookie },
      body: JSON.stringify({
        title: 'Cross-Prof Assignment',
        due_date: dueFuture,
        onedrive_link: 'https://drive.google.com/file/d/abc/view',
        target_type: 'all_students',
        course_id: course.id,
      }),
    });
    assert.equal(res.status, 403);

    // Prof1 creates course assignment
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: prof1Cookie },
      body: JSON.stringify({
        title: 'Course Lab 1',
        due_date: dueFuture,
        onedrive_link: 'https://drive.google.com/file/d/lab1/view',
        target_type: 'all_students',
        course_id: course.id,
      }),
    });
    assert.equal(res.status, 201);
    const courseAsgn = (await res.json()).assignment;
    createdAssignmentIds.push(courseAsgn.id);
    assert.equal(courseAsgn.course_id, course.id);

    // Enrolled s1 sees it; unenrolled s3 is blocked
    res = await fetch(`${base}/assignments?course_id=${course.id}`, {
      headers: { Cookie: s1.cookie },
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).assignments.length, 1);

    res = await fetch(`${base}/assignments/${courseAsgn.id}`, {
      headers: { Cookie: s3.cookie },
    });
    assert.equal(res.status, 403);

    res = await fetch(`${base}/assignments/${courseAsgn.id}/confirmation/start`, {
      method: 'POST',
      headers: { Cookie: s3.cookie },
    });
    assert.equal(res.status, 403);
    console.log('PASS 4: Course assignment scoping and enrollment visibility enforced');

    // 5. Course analytics (s1 confirms -> 1 of 2 enrolled = 50%)
    assert.equal(
      (
        await fetch(`${base}/assignments/${courseAsgn.id}/confirmation/start`, {
          method: 'POST',
          headers: { Cookie: s1.cookie },
        })
      ).status,
      201
    );
    assert.equal(
      (
        await fetch(`${base}/assignments/${courseAsgn.id}/confirmation/confirm`, {
          method: 'POST',
          headers: { Cookie: s1.cookie },
        })
      ).status,
      200
    );

    res = await fetch(`${base}/courses/${course.id}/analytics`, {
      headers: { Cookie: prof1Cookie },
    });
    assert.equal(res.status, 200);
    const ca = (await res.json()).analytics;
    assert.equal(ca.total_enrolled_students, 2);
    assert.equal(ca.total_assignments, 1);
    assert.equal(ca.total_targeted_submissions, 2);
    assert.equal(ca.confirmed_submissions, 1);
    assert.equal(ca.pending_submissions, 1);
    assert.equal(ca.completion_percentage, 50);

    // Student blocked from course analytics (403)
    assert.equal(
      (await fetch(`${base}/courses/${course.id}/analytics`, { headers: { Cookie: s1.cookie } }))
        .status,
      403
    );
    console.log('PASS 5: Course analytics accurate (50%) and admin-scoped');

    // 6. Update course, remove student, and safe delete course (ON DELETE SET NULL preserves assignment)
    res = await fetch(`${base}/courses/${course.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: prof1Cookie },
      body: JSON.stringify({ title: 'Distributed Systems v2' }),
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).course.title, 'Distributed Systems v2');

    res = await fetch(`${base}/courses/${course.id}/students/${s2.user.id}`, {
      method: 'DELETE',
      headers: { Cookie: prof1Cookie },
    });
    assert.equal(res.status, 200);

    res = await fetch(`${base}/courses/${course.id}`, {
      method: 'DELETE',
      headers: { Cookie: prof1Cookie },
    });
    assert.equal(res.status, 200);

    const asgnAfterDelete = await query(
      'SELECT id, course_id FROM assignments WHERE id = $1',
      [courseAsgn.id]
    );
    assert.equal(asgnAfterDelete.rows.length, 1);
    assert.equal(asgnAfterDelete.rows[0].course_id, null);
    console.log('PASS 6: Course update, student removal, and safe delete (ON DELETE SET NULL) verified');

    console.log('ALL_COURSE_TESTS_PASSED');
  } finally {
    if (createdAssignmentIds.length > 0) {
      await query('DELETE FROM assignments WHERE id = ANY($1)', [createdAssignmentIds]).catch(() => {});
    }
    if (createdCourseIds.length > 0) {
      await query('DELETE FROM courses WHERE id = ANY($1)', [createdCourseIds]).catch(() => {});
    }
    if (createdGroupIds.length > 0) {
      await query('DELETE FROM groups WHERE id = ANY($1)', [createdGroupIds]).catch(() => {});
    }
    await query('DELETE FROM assignments WHERE created_by IN (SELECT id FROM users WHERE email = ANY($1))', [testEmails]).catch(() => {});
    await query('DELETE FROM courses WHERE professor_id IN (SELECT id FROM users WHERE email = ANY($1))', [testEmails]).catch(() => {});
    await query('DELETE FROM users WHERE email = ANY($1)', [testEmails]).catch(() => {});
    server.close();
    await closePool().catch(() => {});
  }
};

run().catch((err) => {
  console.error('TEST_FAILED:', err);
  process.exit(1);
});
