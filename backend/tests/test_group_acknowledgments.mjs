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
    'admin.ack@test.joineazy.local',
    'leader.ack@test.joineazy.local',
    'member.ack@test.joineazy.local',
    'outsider.ack@test.joineazy.local',
  ];

  const createdAssignmentIds = [];
  const createdGroupIds = [];

  try {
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
       VALUES ('Ack Admin', $1, NULL, $2, 'admin')`,
      [testEmails[0], adminHash]
    );
    const adminLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmails[0], password: 'AdminPass123' }),
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = extractCookie(adminLogin);

    const registerAndLogin = async (name, email, code) => {
      const reg = await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, student_code: code, password: 'Password123' }),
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

    const leader = await registerAndLogin('Group Leader', testEmails[1], 'ACK101');
    const member = await registerAndLogin('Group Member', testEmails[2], 'ACK102');
    const outsider = await registerAndLogin('Outsider', testEmails[3], 'ACK103');

    // Create group with leader + member
    let res = await fetch(`${base}/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: leader.cookie },
      body: JSON.stringify({ name: 'Ack Team 1' }),
    });
    assert.equal(res.status, 201);
    const grp = (await res.json()).group;
    createdGroupIds.push(grp.id);

    res = await fetch(`${base}/groups/${grp.id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: leader.cookie },
      body: JSON.stringify({ email: member.user.email }),
    });
    assert.equal(res.status, 201);

    const dueFuture = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    // Group assignment + Individual assignment
    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Group Deliverable',
        due_date: dueFuture,
        onedrive_link: 'https://drive.google.com/drive/folders/ack-group',
        target_type: 'specific_groups',
        group_ids: [grp.id],
      }),
    });
    assert.equal(res.status, 201);
    const groupAsgn = (await res.json()).assignment;
    createdAssignmentIds.push(groupAsgn.id);

    res = await fetch(`${base}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: 'Individual Deliverable',
        due_date: dueFuture,
        onedrive_link: 'https://1drv.ms/f/s!AckIndiv',
        target_type: 'all_students',
      }),
    });
    assert.equal(res.status, 201);
    const indivAsgn = (await res.json()).assignment;
    createdAssignmentIds.push(indivAsgn.id);

    // 1. Non-leader member cannot acknowledge (403)
    res = await fetch(`${base}/assignments/${groupAsgn.id}/groups/${grp.id}/acknowledge`, {
      method: 'POST',
      headers: { Cookie: member.cookie },
    });
    assert.equal(res.status, 403);
    console.log('PASS 1: Non-leader member blocked from acknowledging (403)');

    // 2. Outsider cannot acknowledge (403)
    res = await fetch(`${base}/assignments/${groupAsgn.id}/groups/${grp.id}/acknowledge`, {
      method: 'POST',
      headers: { Cookie: outsider.cookie },
    });
    assert.equal(res.status, 403);
    console.log('PASS 2: User outside the group blocked from acknowledging (403)');

    // 3. Cannot group-acknowledge a non-group (all_students) assignment (400)
    res = await fetch(`${base}/assignments/${indivAsgn.id}/groups/${grp.id}/acknowledge`, {
      method: 'POST',
      headers: { Cookie: leader.cookie },
    });
    assert.equal(res.status, 400);
    console.log('PASS 3: Non-group assignment rejects group acknowledgment (400)');

    // 4. Leader acknowledges group assignment (201) + duplicate rejected (409)
    res = await fetch(`${base}/assignments/${groupAsgn.id}/groups/${grp.id}/acknowledge`, {
      method: 'POST',
      headers: { Cookie: leader.cookie },
    });
    assert.equal(res.status, 201);
    const ackData = (await res.json()).acknowledgment;
    assert.equal(ackData.acknowledged_by, leader.user.id);
    assert.equal(ackData.is_late, false);

    res = await fetch(`${base}/assignments/${groupAsgn.id}/groups/${grp.id}/acknowledge`, {
      method: 'POST',
      headers: { Cookie: leader.cookie },
    });
    assert.equal(res.status, 409);
    console.log('PASS 4: Group leader acknowledged (201) and duplicate rejected (409)');

    // 5. All group members see the acknowledged status and 100% progress
    for (const stu of [leader, member]) {
      res = await fetch(`${base}/assignments/${groupAsgn.id}/confirmation`, {
        headers: { Cookie: stu.cookie },
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.group_progress.length, 1);
      assert.equal(data.group_progress[0].acknowledged, true);
      assert.equal(data.group_progress[0].acknowledged_by, leader.user.id);
      assert.equal(data.group_progress[0].confirmed_members, 2);
      assert.equal(data.group_progress[0].total_members, 2);
      assert.equal(data.group_progress[0].progress_percentage, 100);
    }
    console.log('PASS 5: All group members see acknowledged status and 100% progress');

    // 6. Admin assignment analytics reflect group acknowledgment
    res = await fetch(`${base}/analytics/assignments/${groupAsgn.id}`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(res.status, 200);
    const analyticsDetail = await res.json();
    assert.equal(analyticsDetail.summary.total_targeted_students, 2);
    assert.equal(analyticsDetail.summary.confirmed_count, 2);
    assert.equal(analyticsDetail.summary.confirmation_percentage, 100);
    assert.equal(analyticsDetail.group_breakdown[0].acknowledged, true);
    assert.equal(analyticsDetail.group_breakdown[0].confirmed_count, 2);
    console.log('PASS 6: Assignment analytics reflect group acknowledgment (100%)');

    // 7. Individual assignment confirmation still works unchanged
    assert.equal(
      (
        await fetch(`${base}/assignments/${indivAsgn.id}/confirmation/start`, {
          method: 'POST',
          headers: { Cookie: member.cookie },
        })
      ).status,
      201
    );
    assert.equal(
      (
        await fetch(`${base}/assignments/${indivAsgn.id}/confirmation/confirm`, {
          method: 'POST',
          headers: { Cookie: member.cookie },
        })
      ).status,
      200
    );
    console.log('PASS 7: Individual two-step confirmation works unchanged');

    console.log('ALL_GROUP_ACKNOWLEDGMENT_TESTS_PASSED');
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
