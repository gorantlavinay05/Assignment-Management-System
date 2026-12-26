import { getClient, query } from '../config/db.js';
import AppError from '../utils/appError.js';

const verifyGroupsExist = async (client, groupIds) => {
  const { rows } = await client.query(
    `SELECT id, name
     FROM groups
     WHERE id = ANY($1::int[])`,
    [groupIds]
  );
  if (rows.length !== groupIds.length) {
    throw new AppError('One or more target groups do not exist', 400);
  }
};

const getTargetGroups = async (dbClientOrQuery, assignmentId, studentId = null) => {
  const exec = dbClientOrQuery.query
    ? dbClientOrQuery.query.bind(dbClientOrQuery)
    : query;

  if (studentId) {
    const { rows } = await exec(
      `SELECT g.id, g.name
       FROM assignment_targets at
       JOIN groups g ON g.id = at.group_id
       JOIN group_members gm ON gm.group_id = g.id
       WHERE at.assignment_id = $1 AND gm.user_id = $2
       ORDER BY g.name ASC`,
      [assignmentId, studentId]
    );
    return rows;
  }

  const { rows } = await exec(
    `SELECT g.id, g.name
     FROM assignment_targets at
     JOIN groups g ON g.id = at.group_id
     WHERE at.assignment_id = $1
     ORDER BY g.name ASC`,
    [assignmentId]
  );
  return rows;
};

const verifyCourseOwned = async (client, courseId, professorId) => {
  if (courseId === null || courseId === undefined) return null;
  const { rows } = await client.query(
    `SELECT id, code, title, professor_id
     FROM courses
     WHERE id = $1`,
    [courseId]
  );
  if (rows.length === 0) {
    throw new AppError('Referenced course does not exist', 400);
  }
  if (rows[0].professor_id !== professorId) {
    throw new AppError('You can only assign work to courses you own', 403);
  }
  return rows[0];
};

export const createAssignment = async ({
  title,
  description,
  due_date,
  onedrive_link,
  target_type,
  group_ids,
  course_id = null,
  creatorId,
}) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    if (course_id !== null) {
      await verifyCourseOwned(client, course_id, creatorId);
    }

    if (target_type === 'specific_groups') {
      await verifyGroupsExist(client, group_ids);
    }

    const { rows } = await client.query(
      `INSERT INTO assignments (title, description, due_date, onedrive_link, target_type, course_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, title, description, due_date, onedrive_link, target_type, course_id, created_by, created_at, updated_at`,
      [title, description, due_date, onedrive_link, target_type, course_id, creatorId]
    );
    const assignment = rows[0];

    if (target_type === 'specific_groups') {
      await client.query(
        `INSERT INTO assignment_targets (assignment_id, group_id)
         SELECT $1, UNNEST($2::int[])`,
        [assignment.id, group_ids]
      );
    }

    const target_groups =
      target_type === 'specific_groups'
        ? await getTargetGroups(client, assignment.id)
        : [];

    await client.query('COMMIT');
    return {
      ...assignment,
      target_groups,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const listAssignments = async ({ userId, role, courseId = null }) => {
  if (role === 'admin') {
    const params = [];
    const whereClause = courseId !== null ? 'WHERE a.course_id = $1' : '';
    if (courseId !== null) params.push(courseId);

    const { rows } = await query(
      `SELECT a.id,
              a.title,
              a.description,
              a.due_date,
              a.onedrive_link,
              a.target_type,
              a.course_id,
              c.code AS course_code,
              c.title AS course_title,
              a.created_by,
              u.name AS creator_name,
              a.created_at,
              a.updated_at,
              COALESCE(
                json_agg(
                  json_build_object('id', g.id, 'name', g.name)
                  ORDER BY g.name
                ) FILTER (WHERE g.id IS NOT NULL),
                '[]'::json
              ) AS target_groups
       FROM assignments a
       JOIN users u ON u.id = a.created_by
       LEFT JOIN courses c ON c.id = a.course_id
       LEFT JOIN assignment_targets at ON at.assignment_id = a.id
       LEFT JOIN groups g ON g.id = at.group_id
       ${whereClause}
       GROUP BY a.id, u.name, c.code, c.title
       ORDER BY a.due_date ASC, a.created_at DESC`,
      params
    );
    return rows;
  }

  const params = [userId];
  let courseFilterSql = '';
  if (courseId !== null) {
    params.push(courseId);
    courseFilterSql = 'AND a.course_id = $2';
  }

  const { rows } = await query(
    `SELECT a.id,
            a.title,
            a.description,
            a.due_date,
            a.onedrive_link,
            a.target_type,
            a.course_id,
            c.code AS course_code,
            c.title AS course_title,
            a.created_by,
            u.name AS creator_name,
            a.created_at,
            a.updated_at,
            COALESCE(
              (
                SELECT json_agg(
                  json_build_object('id', g.id, 'name', g.name)
                  ORDER BY g.name
                )
                FROM assignment_targets at
                JOIN groups g ON g.id = at.group_id
                JOIN group_members gm ON gm.group_id = g.id
                WHERE at.assignment_id = a.id AND gm.user_id = $1
              ),
              '[]'::json
            ) AS target_groups
     FROM assignments a
     JOIN users u ON u.id = a.created_by
     LEFT JOIN courses c ON c.id = a.course_id
     WHERE (
       a.course_id IS NULL
       OR EXISTS (
         SELECT 1
         FROM course_enrollments ce
         WHERE ce.course_id = a.course_id AND ce.student_id = $1
       )
     )
       AND (
         a.target_type = 'all_students'
         OR EXISTS (
           SELECT 1
           FROM assignment_targets at
           JOIN group_members gm ON gm.group_id = at.group_id
           WHERE at.assignment_id = a.id AND gm.user_id = $1
         )
       )
       ${courseFilterSql}
     ORDER BY a.due_date ASC, a.created_at DESC`,
    params
  );
  return rows;
};

export const getAssignmentById = async ({ assignmentId, userId, role }) => {
  const { rows } = await query(
    `SELECT a.id,
            a.title,
            a.description,
            a.due_date,
            a.onedrive_link,
            a.target_type,
            a.course_id,
            c.code AS course_code,
            c.title AS course_title,
            a.created_by,
            u.name AS creator_name,
            a.created_at,
            a.updated_at
     FROM assignments a
     JOIN users u ON u.id = a.created_by
     LEFT JOIN courses c ON c.id = a.course_id
     WHERE a.id = $1`,
    [assignmentId]
  );

  if (rows.length === 0) {
    throw new AppError('Assignment not found', 404);
  }

  const assignment = rows[0];

  if (role === 'admin') {
    const target_groups =
      assignment.target_type === 'specific_groups'
        ? await getTargetGroups(query, assignmentId)
        : [];
    return { ...assignment, target_groups };
  }

  if (assignment.course_id !== null) {
    const enrolledRes = await query(
      `SELECT 1 FROM course_enrollments WHERE course_id = $1 AND student_id = $2`,
      [assignment.course_id, userId]
    );
    if (enrolledRes.rows.length === 0) {
      throw new AppError('You are not enrolled in the course for this assignment', 403);
    }
  }

  if (assignment.target_type === 'all_students') {
    return { ...assignment, target_groups: [] };
  }

  const studentTargetGroups = await getTargetGroups(query, assignmentId, userId);
  if (studentTargetGroups.length === 0) {
    throw new AppError('You do not have access to this assignment', 403);
  }

  return {
    ...assignment,
    target_groups: studentTargetGroups,
  };
};

export const updateAssignment = async ({ assignmentId, updaterId, updates }) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const existingResult = await client.query(
      `SELECT id, title, description, due_date, onedrive_link, target_type, course_id, created_by, created_at, updated_at
       FROM assignments
       WHERE id = $1
       FOR UPDATE`,
      [assignmentId]
    );
    if (existingResult.rows.length === 0) {
      throw new AppError('Assignment not found', 404);
    }
    const existing = existingResult.rows[0];

    if (updates.course_id !== undefined && updates.course_id !== null) {
      await verifyCourseOwned(client, updates.course_id, updaterId);
    }

    const nextCourseId =
      updates.course_id !== undefined ? updates.course_id : existing.course_id;

    const nextTargetType = updates.target_type ?? existing.target_type;

    if (
      updates.group_ids !== undefined &&
      updates.group_ids.length > 0 &&
      nextTargetType === 'all_students'
    ) {
      throw new AppError(
        'group_ids must not be provided when target_type is all_students',
        400
      );
    }

    if (
      existing.target_type === 'all_students' &&
      nextTargetType === 'specific_groups' &&
      updates.group_ids === undefined
    ) {
      throw new AppError(
        'group_ids is required when switching target_type to specific_groups',
        400
      );
    }

    if (nextTargetType === 'all_students') {
      await client.query(
        `DELETE FROM assignment_targets WHERE assignment_id = $1`,
        [assignmentId]
      );
    } else if (updates.group_ids !== undefined) {
      await verifyGroupsExist(client, updates.group_ids);
      await client.query(
        `DELETE FROM assignment_targets WHERE assignment_id = $1`,
        [assignmentId]
      );
      await client.query(
        `INSERT INTO assignment_targets (assignment_id, group_id)
         SELECT $1, UNNEST($2::int[])`,
        [assignmentId, updates.group_ids]
      );
    }

    const nextTitle = updates.title ?? existing.title;
    const nextDescription =
      updates.description !== undefined ? updates.description : existing.description;
    const nextDueDate = updates.due_date ?? existing.due_date;
    const nextOnedriveLink = updates.onedrive_link ?? existing.onedrive_link;

    const { rows } = await client.query(
      `UPDATE assignments
       SET title = $1,
           description = $2,
           due_date = $3,
           onedrive_link = $4,
           target_type = $5,
           course_id = $6
       WHERE id = $7
       RETURNING id, title, description, due_date, onedrive_link, target_type, course_id, created_by, created_at, updated_at`,
      [
        nextTitle,
        nextDescription,
        nextDueDate,
        nextOnedriveLink,
        nextTargetType,
        nextCourseId,
        assignmentId,
      ]
    );

    const target_groups =
      nextTargetType === 'specific_groups'
        ? await getTargetGroups(client, assignmentId)
        : [];

    await client.query('COMMIT');
    return {
      ...rows[0],
      target_groups,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};
