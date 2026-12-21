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
    'admin.sub@test.joineazy.local',
    's1.sub@test.joineazy.local',
    's2.sub@test.joineazy.local',
    's3.sub@test.joineazy.local',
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

    const adminHash = await hashPassword('AdminPass123');
    await query(
      `INSERT INTO users (name, email, student_code, password_hash, role)
       VALUES ('Sub Admin', 'admin.sub@test.joineazy.local', NULL, $1, 'admin')`,
      [adminHash]
    );
    const adminLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin.sub@test.joineazy.local',
        password: 'AdminPass123',
      }),
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = extractCookie(adminLogin);

    // Capture baseline state before creating test students, groups, and assignments
    const baselineStudentCount = (
      await query("SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'student'")
    ).rows[0].cnt;
    const baselineAllStudentsAsgnsCount = (
      await query("SELECT COUNT(*)::int AS cnt FROM assignments WHERE target_type = 'all_students'")
    ).rows[0].cnt;

    const baselineOverviewRes = await fetch(`${base}/analytics/overview`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(baselineOverviewRes.status, 200);
    const baselineOverview = (await baselineOverviewRes.json()).analytics;

    const baselineGroupsRes = await fetch(`${base}/analytics/groups`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(baselineGroupsRes.status, 200);
    const baselineGroupsCount = (await baselineGroupsRes.json()).groups.length;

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

    const s1 = await registerAndLogin('Student 1', 's1.sub@test.joineazy.local', 'SUB101');
    const s2 = await registerAndLogin('Student 2', 's2.sub@test.joineazy.local', 'SUB102');
    const s3 = await registerAndLogin('Student 3', 's3.sub@test.joineazy.local', 'SUB103');

    // Group A: s1 + s2; Group B: s1 only; s3 is in neither group
    let res = await fetch(`${base}/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
      body: JSON.stringify({ name: 'Sub Group A' }),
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
      body: JSON.stringify({ name: 'Sub Group B' }),
    });
    const groupB = (await res.json()).group;
    createdGroupIds.push(groupB.id);

    const dueFuture = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const duePast = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    // Assignment 1: specific_groups [Group A, Group B] -> targets s1 (in both!) and s2 (2 distinct students)
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'On-Time Group Assignment',
        due_date: dueFuture,
        onedrive_link: 'https://1drv.ms/f/s!Group1',
        target_type: 'specific_groups',
        group_ids: [groupA.id, groupB.id],
      }),
    });
    const asgnOnTime = (await res.json()).assignment;
    createdAssignmentIds.push(asgnOnTime.id);

    // Assignment 2: all_students with past due_date -> targets s1, s2, s3 (3 students)
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Past-Due All Assignment',
        due_date: duePast,
        onedrive_link: 'https://1drv.ms/f/s!AllPast',
        target_type: 'all_students',
      }),
    });
    const asgnLate = (await res.json()).assignment;
    createdAssignmentIds.push(asgnLate.id);

    // 1. Unauthenticated & role separation
    res = await fetch(`${base}/assignments/${asgnOnTime.id}/confirmation`);
    assert.equal(res.status, 401);
    res = await fetch(`${base}/assignments/${asgnOnTime.id}/confirmation/start`, {
      method: 'POST',
      headers: { Cookie: adminCookie },
    });
    assert.equal(res.status, 403);
    res = await fetch(`${base}/analytics/overview`, { headers: { Cookie: s1.cookie } });
    assert.equal(res.status, 403);
    console.log('PASS 1: Auth & role separation enforced (401/403)');

    // 2. Visibility check: s3 cannot access/start/confirm asgnOnTime
    res = await fetch(`${base}/assignments/${asgnOnTime.id}/confirmation`, {
      headers: { Cookie: s3.cookie },
    });
    assert.equal(res.status, 403);
    res = await fetch(`${base}/assignments/${asgnOnTime.id}/confirmation/start`, {
      method: 'POST',
      headers: { Cookie: s3.cookie },
    });
    assert.equal(res.status, 403);
    console.log('PASS 2: Assignment visibility enforced for non-targeted student (403)');

    // 3. Invalid assignment IDs & SQLi
    res = await fetch(`${base}/assignments/abc/confirmation`, {
      headers: { Cookie: s1.cookie },
    });
    assert.equal(res.status, 400);
    res = await fetch(`${base}/assignments/999999/confirmation`, {
      headers: { Cookie: s1.cookie },
    });
    assert.equal(res.status, 404);
    res = await fetch(`${base}/assignments/${asgnOnTime.id}/confirmation/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
      body: JSON.stringify({ group_id: '1 OR 1=1' }),
    });
    assert.equal(res.status, 400);
    console.log('PASS 3: Invalid IDs & SQLi inputs rejected (400/404)');

    // 4. Confirm before step 1 rejected (400)
    res = await fetch(`${base}/assignments/${asgnOnTime.id}/confirmation/confirm`, {
      method: 'POST',
      headers: { Cookie: s1.cookie },
    });
    assert.equal(res.status, 400);
    console.log('PASS 4: Confirm before step 1 rejected (400)');

    // 5. GET not_started status
    res = await fetch(`${base}/assignments/${asgnOnTime.id}/confirmation`, {
      headers: { Cookie: s1.cookie },
    });
    let data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.confirmation.status, 'not_started');
    console.log('PASS 5: Initial status is not_started');

    // 6. Step 1 start + concurrent start calls
    const [st1, st2] = await Promise.all([
      fetch(`${base}/assignments/${asgnOnTime.id}/confirmation/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
        body: JSON.stringify({}),
      }),
      fetch(`${base}/assignments/${asgnOnTime.id}/confirmation/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
        body: JSON.stringify({}),
      }),
    ]);
    assert.ok([200, 201, 409].includes(st1.status));
    assert.ok([200, 201, 409].includes(st2.status));
    console.log('PASS 6: Concurrent step 1 start handled safely');

    // 7. Concurrent step 2 confirm (on-time) & client timestamp manipulation ignored
    const [cf1, cf2] = await Promise.all([
      fetch(`${base}/assignments/${asgnOnTime.id}/confirmation/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
        body: JSON.stringify({ confirmed_at: duePast, is_late: true, student_id: s2.user.id }),
      }),
      fetch(`${base}/assignments/${asgnOnTime.id}/confirmation/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: s1.cookie },
        body: JSON.stringify({}),
      }),
    ]);
    const cfStatuses = [cf1.status, cf2.status].sort();
    assert.deepEqual(cfStatuses, [200, 409]);
    const okConfirm = cf1.status === 200 ? await cf1.json() : await cf2.json();
    assert.equal(okConfirm.confirmation.status, 'confirmed');
    assert.equal(okConfirm.confirmation.student_id, s1.user.id);
    assert.equal(okConfirm.confirmation.is_late, false);
    assert.equal(okConfirm.confirmation.timeliness, 'on_time');
    const originalConfirmedAt = okConfirm.confirmation.confirmed_at;
    console.log('PASS 7: Concurrent confirm handled (200 & 409), on-time computed server-side');

    // 8. Attempted reversal / duplicate confirmation blocked (409) & confirmed_at preserved
    res = await fetch(`${base}/assignments/${asgnOnTime.id}/confirmation/start`, {
      method: 'POST',
      headers: { Cookie: s1.cookie },
    });
    assert.equal(res.status, 409);
    res = await fetch(`${base}/assignments/${asgnOnTime.id}/confirmation`, {
      headers: { Cookie: s1.cookie },
    });
    data = await res.json();
    assert.equal(data.confirmation.confirmed_at, originalConfirmedAt);
    assert.equal(data.group_progress.length, 2); // s1 is in Group A (1/2 = 50%) and Group B (1/1 = 100%)
    console.log('PASS 8: Reversal blocked (409), original timestamp preserved, group_progress accurate');

    // 9. Late confirmation allowed after due_date (s2 confirms asgnLate)
    res = await fetch(`${base}/assignments/${asgnLate.id}/confirmation/start`, {
      method: 'POST',
      headers: { Cookie: s2.cookie },
    });
    assert.equal(res.status, 201);
    res = await fetch(`${base}/assignments/${asgnLate.id}/confirmation/confirm`, {
      method: 'POST',
      headers: { Cookie: s2.cookie },
    });
    data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.confirmation.status, 'confirmed');
    assert.equal(data.confirmation.is_late, true);
    assert.equal(data.confirmation.timeliness, 'late');
    console.log('PASS 9: Late confirmation allowed and classified as late');

    // 10. Analytics accuracy checks (baseline-relative so existing DB records are preserved)
    // Expected deltas from this test run:
    // - 2 new assignments: asgnOnTime (2 distinct students: s1, s2) + asgnLate (all_students: baselineStudentCount + 3)
    // - 3 new students also increase existing all_students assignment targets by 3 * baselineAllStudentsAsgnsCount
    // - 2 new confirmations: 1 on-time (s1 on asgnOnTime), 1 late (s2 on asgnLate)
    const expectedTotalAssignments = baselineOverview.total_assignments + 2;
    const expectedTotalStudentsTargeted = baselineStudentCount + 3;
    const addedSubmissionsFromExistingAll = 3 * baselineAllStudentsAsgnsCount;
    const expectedTotalTargetedSubmissions =
      baselineOverview.total_targeted_submissions +
      addedSubmissionsFromExistingAll +
      2 +
      (baselineStudentCount + 3);
    const expectedTotalConfirmed = baselineOverview.total_confirmed + 2;
    const expectedTotalPending =
      baselineOverview.total_pending +
      addedSubmissionsFromExistingAll +
      1 +
      (baselineStudentCount + 2);
    const expectedOnTime = baselineOverview.on_time_confirmations + 1;
    const expectedLate = baselineOverview.late_confirmations + 1;
    const expectedPct = Number(
      ((expectedTotalConfirmed / expectedTotalTargetedSubmissions) * 100).toFixed(2)
    );

    res = await fetch(`${base}/analytics/overview`, { headers: { Cookie: adminCookie } });
    const overview = (await res.json()).analytics;
    assert.equal(res.status, 200);
    assert.equal(overview.total_assignments, expectedTotalAssignments);
    assert.equal(overview.total_students_targeted, expectedTotalStudentsTargeted);
    assert.equal(overview.total_targeted_submissions, expectedTotalTargetedSubmissions);
    assert.equal(overview.total_confirmed, expectedTotalConfirmed);
    assert.equal(overview.total_pending, expectedTotalPending);
    assert.equal(overview.on_time_confirmations, expectedOnTime);
    assert.equal(overview.late_confirmations, expectedLate);
    assert.equal(overview.confirmation_percentage, expectedPct);
    console.log('PASS 10a: Overview analytics exact relative to baseline (no multi-group double counting)');

    res = await fetch(`${base}/analytics/assignments/${asgnOnTime.id}`, {
      headers: { Cookie: adminCookie },
    });
    const detail = await res.json();
    assert.equal(res.status, 200);
    assert.equal(detail.summary.total_targeted_students, 2);
    assert.equal(detail.summary.confirmed_count, 1);
    assert.equal(detail.student_statuses.length, 2);
    assert.equal(JSON.stringify(detail).includes('password_hash'), false);
    console.log('PASS 10b: Assignment detail analytics exact & no password_hash');

    res = await fetch(`${base}/analytics/groups`, { headers: { Cookie: adminCookie } });
    const groupStats = (await res.json()).groups;
    assert.equal(res.status, 200);
    assert.equal(groupStats.length, baselineGroupsCount + 2);
    const groupAStat = groupStats.find((g) => g.group_id === groupA.id);
    const groupBStat = groupStats.find((g) => g.group_id === groupB.id);
    assert.equal(groupAStat.member_count, 2);
    assert.equal(groupAStat.confirmed_count, 2);
    assert.equal(groupBStat.member_count, 1);
    assert.equal(groupBStat.confirmed_count, 1);
    console.log('PASS 10c: Group analytics returned accurately relative to baseline');

    res = await fetch(`${base}/analytics/students`, { headers: { Cookie: adminCookie } });
    const studentStats = (await res.json()).students;
    assert.equal(res.status, 200);
    assert.equal(studentStats.length, baselineStudentCount + 3);
    const s1Stat = studentStats.find((s) => s.student_id === s1.user.id);
    assert.equal(s1Stat.assigned_count, baselineAllStudentsAsgnsCount + 2);
    assert.equal(s1Stat.confirmed_count, 1);
    assert.equal(s1Stat.on_time_count, 1);
    assert.equal(s1Stat.late_count, 0);
    assert.equal(s1Stat.pending_count, baselineAllStudentsAsgnsCount + 1);
    assert.equal(JSON.stringify(studentStats).includes('password_hash'), false);
    console.log('PASS 10d: Student analytics exact relative to baseline & no password_hash');

    console.log('ALL_SUBMISSION_AND_ANALYTICS_TESTS_PASSED');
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
