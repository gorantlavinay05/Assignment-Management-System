import { getClient, query } from '../config/db.js';
import AppError from '../utils/appError.js';

const getGroupMembersList = async (dbClientOrQuery, groupId) => {
  const exec = dbClientOrQuery.query
    ? dbClientOrQuery.query.bind(dbClientOrQuery)
    : query;

  const { rows } = await exec(
    `SELECT gm.id,
            gm.user_id,
            u.name,
            u.email,
            u.student_code,
            gm.role_in_group,
            gm.joined_at
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = $1
     ORDER BY (gm.role_in_group = 'leader') DESC, gm.joined_at ASC`,
    [groupId]
  );
  return rows;
};

const assertGroupExistsAndGet = async (dbClient, groupId) => {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  const { rows } = await exec(
    `SELECT id, name, created_by, created_at, updated_at
     FROM groups
     WHERE id = $1`,
    [groupId]
  );
  if (rows.length === 0) {
    throw new AppError('Group not found', 404);
  }
  return rows[0];
};

const assertGroupLeader = async (dbClient, groupId, userId) => {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  const { rows } = await exec(
    `SELECT role_in_group
     FROM group_members
     WHERE group_id = $1 AND user_id = $2`,
    [groupId, userId]
  );
  if (rows.length === 0 || rows[0].role_in_group !== 'leader') {
    throw new AppError('Only a group leader can manage this group', 403);
  }
};

export const createGroup = async ({ name, creatorId }) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const groupResult = await client.query(
      `INSERT INTO groups (name, created_by)
       VALUES ($1, $2)
       RETURNING id, name, created_by, created_at, updated_at`,
      [name, creatorId]
    );
    const group = groupResult.rows[0];

    await client.query(
      `INSERT INTO group_members (group_id, user_id, role_in_group)
       VALUES ($1, $2, 'leader')`,
      [group.id, creatorId]
    );

    const members = await getGroupMembersList(client, group.id);
    await client.query('COMMIT');

    return {
      ...group,
      members,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const listGroupsForUser = async ({ userId, role }) => {
  if (role === 'admin') {
    const { rows } = await query(
      `SELECT g.id,
              g.name,
              g.created_by,
              u.name AS creator_name,
              g.created_at,
              g.updated_at,
              COUNT(gm.id)::int AS member_count
       FROM groups g
       JOIN users u ON u.id = g.created_by
       LEFT JOIN group_members gm ON gm.group_id = g.id
       GROUP BY g.id, u.name
       ORDER BY g.created_at DESC`
    );
    return rows;
  }

  const { rows } = await query(
    `SELECT g.id,
            g.name,
            g.created_by,
            u.name AS creator_name,
            my_gm.role_in_group AS my_role,
            g.created_at,
            g.updated_at,
            COUNT(all_gm.id)::int AS member_count
     FROM groups g
     JOIN group_members my_gm ON my_gm.group_id = g.id AND my_gm.user_id = $1
     JOIN users u ON u.id = g.created_by
     LEFT JOIN group_members all_gm ON all_gm.group_id = g.id
     GROUP BY g.id, u.name, my_gm.role_in_group
     ORDER BY g.created_at DESC`,
    [userId]
  );
  return rows;
};

export const getGroupById = async ({ groupId, userId, role }) => {
  const group = await assertGroupExistsAndGet(null, groupId);

  if (role !== 'admin') {
    const membership = await query(
      `SELECT role_in_group
       FROM group_members
       WHERE group_id = $1 AND user_id = $2`,
      [groupId, userId]
    );
    if (membership.rows.length === 0) {
      throw new AppError('You do not have access to this group', 403);
    }
  }

  const members = await getGroupMembersList(query, groupId);
  return {
    ...group,
    members,
  };
};

export const updateGroup = async ({ groupId, userId, name }) => {
  await assertGroupExistsAndGet(null, groupId);
  await assertGroupLeader(null, groupId, userId);

  const { rows } = await query(
    `UPDATE groups
     SET name = $1
     WHERE id = $2
     RETURNING id, name, created_by, created_at, updated_at`,
    [name, groupId]
  );

  const members = await getGroupMembersList(query, groupId);
  return {
    ...rows[0],
    members,
  };
};

export const addGroupMember = async ({
  groupId,
  actorId,
  email,
  student_code,
}) => {
  await assertGroupExistsAndGet(null, groupId);
  await assertGroupLeader(null, groupId, actorId);

  const userLookup = email
    ? await query(
        `SELECT id, name, email, student_code, role
         FROM users
         WHERE email = $1`,
        [email]
      )
    : await query(
        `SELECT id, name, email, student_code, role
         FROM users
         WHERE student_code = $1`,
        [student_code]
      );

  if (userLookup.rows.length === 0) {
    throw new AppError('Student not found', 404);
  }

  const targetUser = userLookup.rows[0];
  if (targetUser.role !== 'student') {
    throw new AppError('Only student accounts can be added to groups', 400);
  }

  try {
    const { rows } = await query(
      `INSERT INTO group_members (group_id, user_id, role_in_group)
       VALUES ($1, $2, 'member')
       RETURNING id, group_id, user_id, role_in_group, joined_at`,
      [groupId, targetUser.id]
    );

    return {
      id: rows[0].id,
      group_id: rows[0].group_id,
      user_id: targetUser.id,
      name: targetUser.name,
      email: targetUser.email,
      student_code: targetUser.student_code,
      role_in_group: rows[0].role_in_group,
      joined_at: rows[0].joined_at,
    };
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError('Student is already a member of this group', 409);
    }
    throw err;
  }
};

export const removeGroupMember = async ({ groupId, actorId, targetUserId }) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const group = await assertGroupExistsAndGet(client, groupId);
    await assertGroupLeader(client, groupId, actorId);

    // Lock group_members rows for this group to serialize concurrent removals
    const { rows: members } = await client.query(
      `SELECT id, user_id, role_in_group
       FROM group_members
       WHERE group_id = $1
       FOR UPDATE`,
      [groupId]
    );

    const target = members.find((m) => m.user_id === targetUserId);
    if (!target) {
      throw new AppError('User is not a member of this group', 404);
    }

    if (targetUserId === group.created_by) {
      throw new AppError('Cannot remove the group creator from the group', 400);
    }

    if (target.role_in_group === 'leader') {
      const leaderCount = members.filter(
        (m) => m.role_in_group === 'leader'
      ).length;
      if (leaderCount <= 1) {
        throw new AppError('Cannot remove the final leader of the group', 400);
      }
    }

    await client.query(
      `DELETE FROM group_members
       WHERE group_id = $1 AND user_id = $2`,
      [groupId, targetUserId]
    );

    await client.query('COMMIT');
    return { removedUserId: targetUserId };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};
