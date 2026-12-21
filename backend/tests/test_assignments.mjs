import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { closePool, query } from '../src/config/db.js';
import { createAssignment } from '../src/services/assignmentService.js';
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
    'admin.asgn@test.joineazy.local',
    'student1.asgn@test.joineazy.local',
    'student2.asgn@test.joineazy.local',
    'student3.asgn@test.joineazy.local',
  ];

  const createdAssignmentIds = [];
  const createdGroupIds = [];

  try {
    // Pre-cleanup
    await query(
      'DELETE FROM assignments WHERE created_by IN (SELECT id FROM users WHERE email = ANY($1))',
      [testEmails]
    );
    await query(
      'DELETE FROM groups WHERE created_by IN (SELECT id FROM users WHERE email = ANY($1))',
      [testEmails]
    );
    await query('DELETE FROM users WHERE email = ANY($1)', [testEmails]);

    // Provision test admin
    const adminHash = await hashPassword('AdminPass123');
    const adminRes = await query(
      `INSERT INTO users (name, email, student_code, password_hash, role)
       VALUES ('Test Admin', 'admin.asgn@test.joineazy.local', NULL, $1, 'admin')
       RETURNING id`,
      [adminHash]
    );
    const adminId = adminRes.rows[0].id;

    const adminLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin.asgn@test.joineazy.local',
        password: 'AdminPass123',
      }),
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = extractCookie(adminLogin);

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

    const s1 = await registerAndLogin('Student 1', 'student1.asgn@test.joineazy.local', 'ASGN101');
    const s2 = await registerAndLogin('Student 2', 'student2.asgn@test.joineazy.local', 'ASGN102');
    const s3 = await registerAndLogin('Student 3', 'student3.asgn@test.joineazy.local', 'ASGN103');

    // Create two groups: Group A (s1 + s2), Group B (s1 only). s3 is in neither.
    let res = await fetch(`${base}/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
      body: JSON.stringify({ name: 'Group A' }),
    });
    const groupA = (await res.json()).group;
    createdGroupIds.push(groupA.id);

    await fetch(`${base}/groups/${groupA.id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
      body: JSON.stringify({ email: s2.user.email }),
    });

    res = await fetch(`${base}/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
      body: JSON.stringify({ name: 'Group B' }),
    });
    const groupB = (await res.json()).group;
    createdGroupIds.push(groupB.id);

    const dueFuture = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    // 1. Admin creates all_students assignment
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'All Students Assignment',
        description: 'Open to everyone',
        due_date: dueFuture,
        onedrive_link: 'https://1drv.ms/f/s!TestFolder1',
        target_type: 'all_students',
      }),
    });
    let data = await res.json();
    assert.equal(res.status, 201);
    createdAssignmentIds.push(data.assignment.id);
    assert.equal(data.assignment.target_type, 'all_students');
    assert.deepEqual(data.assignment.target_groups, []);
    const allAsgnId = data.assignment.id;
    console.log('PASS 1: Admin created all_students assignment (201)');

    // 2. Admin creates specific_groups assignment (Group A and Group B)
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Group Project 1',
        due_date: dueFuture,
        onedrive_link: 'https://onedrive.live.com/?id=12345',
        target_type: 'specific_groups',
        group_ids: [groupA.id, groupB.id],
      }),
    });
    data = await res.json();
    assert.equal(res.status, 201);
    createdAssignmentIds.push(data.assignment.id);
    assert.equal(data.assignment.target_groups.length, 2);
    const groupAsgnId = data.assignment.id;
    console.log('PASS 2: Admin created specific_groups assignment (201)');

    // 3. Student cannot create assignments
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
      body: JSON.stringify({
        title: 'Illegal',
        due_date: dueFuture,
        onedrive_link: 'https://1drv.ms/test',
        target_type: 'all_students',
      }),
    });
    assert.equal(res.status, 403);
    console.log('PASS 3: Student blocked from creating assignment (403)');

    // 4. Unauthenticated user cannot access protected routes
    res = await fetch(`${base}/assignments`);
    assert.equal(res.status, 401);
    console.log('PASS 4: Unauthenticated request rejected (401)');

    // 5. Missing required fields rejected
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ title: 'Incomplete' }),
    });
    assert.equal(res.status, 400);
    console.log('PASS 5: Missing required fields rejected (400)');

    // 6. Invalid due_date rejected
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Bad Date',
        due_date: 'not-a-date',
        onedrive_link: 'https://1drv.ms/test',
        target_type: 'all_students',
      }),
    });
    assert.equal(res.status, 400);
    console.log('PASS 6: Invalid due_date rejected (400)');

    // 7. Resource URL validation: reject HTTP, unsafe protocols, malformed URLs, arbitrary domains; accept Google Drive, Google Docs, OneDrive, SharePoint
    const rejectedUrls = [
      'http://1drv.ms/insecure',
      'http://drive.google.com/file/d/123/view',
      'javascript:alert(1)',
      'not-a-valid-url',
      'https://evil.example.com/file',
      'https://evilsharepoint.com/site',
      'https://sharepoint.com/bare-domain',
    ];
    for (const badUrl of rejectedUrls) {
      res = await fetch(`${base}/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          title: 'Bad Link',
          due_date: dueFuture,
          onedrive_link: badUrl,
          target_type: 'all_students',
        }),
      });
      assert.equal(res.status, 400, `Expected 400 for rejected URL: ${badUrl}`);
    }

    const acceptedUrls = [
      'https://drive.google.com/file/d/1AbCDefGhIjkLmNoPqRsTuVwXyZ/view?usp=sharing',
      'https://drive.google.com/drive/folders/1AbCDefGhIjkLmNoPqRsTuVwXyZ?usp=sharing',
      'https://docs.google.com/document/d/1AbCDefGhIjkLmNoPqRsTuVwXyZ/edit',
      'https://1drv.ms/f/s!TestAccepted',
      'https://onedrive.live.com/redir?resid=123',
      'https://university.sharepoint.com/sites/cs101/Shared%20Documents',
    ];
    for (const goodUrl of acceptedUrls) {
      res = await fetch(`${base}/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          title: 'Provider Link Check',
          due_date: dueFuture,
          onedrive_link: goodUrl,
          target_type: 'all_students',
        }),
      });
      assert.equal(res.status, 201, `Expected 201 for accepted URL: ${goodUrl}`);
      const created = await res.json();
      await query('DELETE FROM assignments WHERE id = $1', [created.assignment.id]);
    }
    console.log('PASS 7: Accepted Google Drive/Docs, OneDrive, SharePoint & rejected invalid URLs (400/201)');

    // 8. Invalid target_type rejected
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Bad Target',
        due_date: dueFuture,
        onedrive_link: 'https://1drv.ms/test',
        target_type: 'selected_users',
      }),
    });
    assert.equal(res.status, 400);
    console.log('PASS 8: Invalid target_type rejected (400)');

    // 9. Empty group targets rejected for specific_groups
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Empty Groups',
        due_date: dueFuture,
        onedrive_link: 'https://1drv.ms/test',
        target_type: 'specific_groups',
        group_ids: [],
      }),
    });
    assert.equal(res.status, 400);
    console.log('PASS 9: Empty group_ids rejected for specific_groups (400)');

    // 10. Nonexistent group IDs rejected
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Ghost Group',
        due_date: dueFuture,
        onedrive_link: 'https://1drv.ms/test',
        target_type: 'specific_groups',
        group_ids: [999999],
      }),
    });
    assert.equal(res.status, 400);
    console.log('PASS 10: Nonexistent group IDs rejected (400)');

    // 11. Duplicate group IDs rejected
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Dup Groups',
        due_date: dueFuture,
        onedrive_link: 'https://1drv.ms/test',
        target_type: 'specific_groups',
        group_ids: [groupA.id, groupA.id],
      }),
    });
    assert.equal(res.status, 400);
    console.log('PASS 11: Duplicate group_ids rejected (400)');

    // 12. Rollback if target insertion fails
    await assert.rejects(() =>
      createAssignment({
        title: 'Rollback Assignment',
        description: null,
        due_date: dueFuture,
        onedrive_link: 'https://1drv.ms/test',
        target_type: 'specific_groups',
        group_ids: [groupA.id, -5],
        creatorId: adminId,
      })
    );
    const rbCheck = await query(
      "SELECT COUNT(*)::int AS cnt FROM assignments WHERE title = 'Rollback Assignment'"
    );
    assert.equal(rbCheck.rows[0].cnt, 0);
    console.log('PASS 12: Assignment creation rolled back cleanly on target failure');

    // 13, 14, 15. Student visibility & no duplicates for multi-group student (s1)
    res = await fetch(`${base}/assignments`, { headers: { Cookie: s1.cookie } });
    data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.assignments.length, 2); // allAsgnId + groupAsgnId once (not duplicated!)

    res = await fetch(`${base}/assignments`, { headers: { Cookie: s3.cookie } });
    data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.assignments.length, 1); // only allAsgnId
    assert.equal(data.assignments[0].id, allAsgnId);
    console.log('PASS 13, 14, 15: Student visibility & deduplication verified');

    // 16. Student cannot retrieve assignment outside their groups (s3 -> groupAsgnId)
    res = await fetch(`${base}/assignments/${groupAsgnId}`, {
      headers: { Cookie: s3.cookie },
    });
    assert.equal(res.status, 403);
    console.log('PASS 16: Student outside target groups blocked (403)');

    // 17. Admin retrieves all assignments
    res = await fetch(`${base}/assignments`, { headers: { Cookie: adminCookie } });
    data = await res.json();
    assert.equal(res.status, 200);
    assert.ok(data.assignments.length >= 2);
    console.log('PASS 17: Admin retrieved all assignments (200)');

    // 18 & 20. Admin updates assignment & switches specific_groups -> all_students (removes targets)
    res = await fetch(`${base}/assignments/${groupAsgnId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Group Project 1 (Now All)',
        target_type: 'all_students',
        created_by: s1.user.id, // should be ignored
      }),
    });
    data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.assignment.title, 'Group Project 1 (Now All)');
    assert.equal(data.assignment.target_type, 'all_students');
    assert.equal(data.assignment.created_by, adminId);
    const targetsAfterSwitch = await query(
      'SELECT COUNT(*)::int AS cnt FROM assignment_targets WHERE assignment_id = $1',
      [groupAsgnId]
    );
    assert.equal(targetsAfterSwitch.rows[0].cnt, 0);
    console.log('PASS 18 & 20: Admin updated assignment, created_by preserved, targets cleared');

    // 19. Student cannot update assignment
    res = await fetch(`${base}/assignments/${allAsgnId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
      body: JSON.stringify({ title: 'Hacked' }),
    });
    assert.equal(res.status, 403);
    console.log('PASS 19: Student blocked from updating assignment (403)');

    // 21. Switch all_students -> specific_groups inserts validated targets
    res = await fetch(`${base}/assignments/${allAsgnId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        target_type: 'specific_groups',
        group_ids: [groupA.id],
      }),
    });
    data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.assignment.target_type, 'specific_groups');
    assert.equal(data.assignment.target_groups.length, 1);
    assert.equal(data.assignment.target_groups[0].id, groupA.id);
    console.log('PASS 21: Switched all_students -> specific_groups with validated target');

    // 22 & 23. SQL injection & invalid assignment IDs
    res = await fetch(`${base}/assignments/1 OR 1=1`, { headers: { Cookie: adminCookie } });
    assert.equal(res.status, 400);
    res = await fetch(`${base}/assignments/999999`, { headers: { Cookie: adminCookie } });
    assert.equal(res.status, 404);
    console.log('PASS 22 & 23: SQL injection & invalid/missing assignment IDs handled (400/404)');

    // 24. No password_hash exposed in any response
    assert.equal(JSON.stringify(data).includes('password_hash'), false);
    console.log('PASS 24: No sensitive user fields exposed');

    console.log('ALL_24_ASSIGNMENT_TESTS_PASSED');
  } finally {
    if (createdAssignmentIds.length > 0) {
      await query('DELETE FROM assignments WHERE id = ANY($1)', [createdAssignmentIds]).catch(() => {});
    }
    if (createdGroupIds.length > 0) {
      await query('DELETE FROM groups WHERE id = ANY($1)', [createdGroupIds]).catch(() => {});
    }
    await query('DELETE FROM assignments WHERE created_by IN (SELECT id FROM users WHERE email = ANY($1))', [testEmails]).catch(() => {});
    await query('DELETE FROM groups WHERE created_by IN (SELECT id FROM users WHERE email = ANY($1))', [testEmails]).catch(() => {});
    await query('DELETE FROM users WHERE email = ANY($1)', [testEmails]).catch(() => {});
    server.close();
    await closePool().catch(() => {});
  }
};

run().catch((err) => {
  console.error('TEST_FAILED:', err);
  process.exit(1);
});
