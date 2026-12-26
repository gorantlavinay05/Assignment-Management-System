import { getClient, query } from '../config/db.js';
import AppError from '../utils/appError.js';

const getAssignmentAndCheckVisibility = async (dbClientOrQuery, assignmentId, studentId) => {
  const exec = dbClientOrQuery.query
    ? dbClientOrQuery.query.bind(dbClientOrQuery)
    : query;

  const { rows } = await exec(
    `SELECT id, title, due_date, target_type, course_id
     FROM assignments
     WHERE id = $1`,
    [assignmentId]
  );

  if (rows.length === 0) {
    throw new AppError('Assignment not found', 404);
  }

  const assignment = rows[0];

  if (assignment.course_id !== null) {
    const enrolledCheck = await exec(
      `SELECT 1 FROM course_enrollments WHERE course_id = $1 AND student_id = $2`,
      [assignment.course_id, studentId]
    );
    if (enrolledCheck.rows.length === 0) {
      throw new AppError('You are not enrolled in the course for this assignment', 403);
    }
  }

  if (assignment.target_type === 'specific_groups') {
    const accessCheck = await exec(
      `SELECT at.group_id
       FROM assignment_targets at
       JOIN group_members gm ON gm.group_id = at.group_id
       WHERE at.assignment_id = $1 AND gm.user_id = $2
       ORDER BY at.group_id ASC`,
      [assignmentId, studentId]
    );
    if (accessCheck.rows.length === 0) {
      throw new AppError('You do not have access to this assignment', 403);
    }
    return {
      assignment,
      eligibleGroupIds: accessCheck.rows.map((r) => r.group_id),
    };
  }

  return { assignment, eligibleGroupIds: null };
};

const resolveGroupIdForStudent = async (
  client,
  { assignment, studentId, requestedGroupId, eligibleGroupIds }
) => {
  if (requestedGroupId !== null) {
    const memberCheck = await client.query(
      `SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2`,
      [requestedGroupId, studentId]
    );
    if (memberCheck.rows.length === 0) {
      throw new AppError('You are not a member of the specified group', 403);
    }
    if (
      assignment.target_type === 'specific_groups' &&
      !eligibleGroupIds.includes(requestedGroupId)
    ) {
      throw new AppError('The specified group is not targeted by this assignment', 400);
    }
    return requestedGroupId;
  }

  if (assignment.target_type === 'specific_groups' && eligibleGroupIds.length > 0) {
    return eligibleGroupIds[0];
  }

  return null;
};

const formatConfirmation = (row, dueDate) => {
  const isConfirmed = row.status === 'confirmed' && row.confirmed_at !== null;
  const isLate = isConfirmed
    ? new Date(row.confirmed_at).getTime() > new Date(dueDate).getTime()
    : false;

  return {
    id: row.id,
    assignment_id: row.assignment_id,
    student_id: row.student_id,
    group_id: row.group_id,
    status: row.status,
    step1_initiated_at: row.step1_initiated_at,
    confirmed_at: row.confirmed_at,
    updated_at: row.updated_at,
    due_date: dueDate,
    is_late: isLate,
    timeliness: isConfirmed ? (isLate ? 'late' : 'on_time') : null,
  };
};

export const startConfirmation = async ({
  assignmentId,
  studentId,
  groupId: requestedGroupId,
}) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { assignment, eligibleGroupIds } = await getAssignmentAndCheckVisibility(
      client,
      assignmentId,
      studentId
    );

    const resolvedGroupId = await resolveGroupIdForStudent(client, {
      assignment,
      studentId,
      requestedGroupId,
      eligibleGroupIds,
    });

    const existing = await client.query(
      `SELECT id, assignment_id, student_id, group_id, status, step1_initiated_at, confirmed_at, updated_at
       FROM submission_confirmations
       WHERE assignment_id = $1 AND student_id = $2
       FOR UPDATE`,
      [assignmentId, studentId]
    );

    if (existing.rows.length > 0) {
      const current = existing.rows[0];
      if (current.status === 'confirmed') {
        throw new AppError('Assignment submission is already confirmed', 409);
      }
      await client.query('COMMIT');
      return {
        created: false,
        confirmation: formatConfirmation(current, assignment.due_date),
      };
    }

    const inserted = await client.query(
      `INSERT INTO submission_confirmations (assignment_id, student_id, group_id, status, step1_initiated_at)
       VALUES ($1, $2, $3, 'pending_confirm', NOW())
       RETURNING id, assignment_id, student_id, group_id, status, step1_initiated_at, confirmed_at, updated_at`,
      [assignmentId, studentId, resolvedGroupId]
    );

    await client.query('COMMIT');
    return {
      created: true,
      confirmation: formatConfirmation(inserted.rows[0], assignment.due_date),
    };
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      throw new AppError('Confirmation already initiated for this assignment', 409);
    }
    throw err;
  } finally {
    client.release();
  }
};

export const confirmSubmission = async ({ assignmentId, studentId }) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { assignment } = await getAssignmentAndCheckVisibility(
      client,
      assignmentId,
      studentId
    );

    const existing = await client.query(
      `SELECT id, assignment_id, student_id, group_id, status, step1_initiated_at, confirmed_at, updated_at
       FROM submission_confirmations
       WHERE assignment_id = $1 AND student_id = $2
       FOR UPDATE`,
      [assignmentId, studentId]
    );

    if (existing.rows.length === 0) {
      throw new AppError(
        'Please initiate confirmation (step 1) before confirming submission',
        400
      );
    }

    const current = existing.rows[0];
    if (current.status === 'confirmed') {
      throw new AppError('Assignment submission is already confirmed', 409);
    }

    const updated = await client.query(
      `UPDATE submission_confirmations
       SET status = 'confirmed',
           confirmed_at = NOW()
       WHERE id = $1
       RETURNING id, assignment_id, student_id, group_id, status, step1_initiated_at, confirmed_at, updated_at`,
      [current.id]
    );

    await client.query('COMMIT');
    return formatConfirmation(updated.rows[0], assignment.due_date);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const getStudentConfirmationStatus = async ({ assignmentId, studentId }) => {
  const { assignment } = await getAssignmentAndCheckVisibility(
    query,
    assignmentId,
    studentId
  );

  const { rows } = await query(
    `SELECT id, assignment_id, student_id, group_id, status, step1_initiated_at, confirmed_at, updated_at
     FROM submission_confirmations
     WHERE assignment_id = $1 AND student_id = $2`,
    [assignmentId, studentId]
  );

  const confirmation =
    rows.length > 0
      ? formatConfirmation(rows[0], assignment.due_date)
      : {
          id: null,
          assignment_id: assignmentId,
          student_id: studentId,
          group_id: null,
          status: 'not_started',
          step1_initiated_at: null,
          confirmed_at: null,
          updated_at: null,
          due_date: assignment.due_date,
          is_late: false,
          timeliness: null,
        };

  // Include progress for the student's relevant groups on this assignment
  const groupProgressResult = await query(
    `SELECT g.id AS group_id,
            g.name AS group_name,
            gm_me.role_in_group AS my_role_in_group,
            gsa.id AS ack_id,
            gsa.acknowledged_at,
            gsa.acknowledged_by,
            ack_user.name AS acknowledged_by_name,
            COUNT(DISTINCT gm_all.user_id)::int AS total_members,
            COUNT(DISTINCT CASE
              WHEN sc.status = 'confirmed' OR gsa.id IS NOT NULL THEN gm_all.user_id
            END)::int AS confirmed_members
     FROM group_members gm_me
     JOIN groups g ON g.id = gm_me.group_id
     JOIN group_members gm_all ON gm_all.group_id = g.id
     LEFT JOIN group_submission_acknowledgments gsa
       ON gsa.assignment_id = $1 AND gsa.group_id = g.id
     LEFT JOIN users ack_user ON ack_user.id = gsa.acknowledged_by
     LEFT JOIN submission_confirmations sc
       ON sc.assignment_id = $1 AND sc.student_id = gm_all.user_id
     WHERE gm_me.user_id = $2
       AND (
         $3::varchar = 'all_students'
         OR EXISTS (
           SELECT 1 FROM assignment_targets at
           WHERE at.assignment_id = $1 AND at.group_id = g.id
         )
       )
     GROUP BY g.id, g.name, gm_me.role_in_group, gsa.id, gsa.acknowledged_at, gsa.acknowledged_by, ack_user.name
     ORDER BY g.name ASC`,
    [assignmentId, studentId, assignment.target_type]
  );

  const group_progress = groupProgressResult.rows.map((row) => ({
    group_id: row.group_id,
    group_name: row.group_name,
    my_role_in_group: row.my_role_in_group,
    is_group_assignment: assignment.target_type === 'specific_groups',
    acknowledged: Boolean(row.ack_id),
    acknowledged_at: row.acknowledged_at || null,
    acknowledged_by: row.acknowledged_by || null,
    acknowledged_by_name: row.acknowledged_by_name || null,
    acknowledged_is_late: row.acknowledged_at
      ? new Date(row.acknowledged_at).getTime() >
        new Date(assignment.due_date).getTime()
      : false,
    total_members: row.total_members,
    confirmed_members: row.confirmed_members,
    progress_percentage:
      row.total_members > 0
        ? Number(((row.confirmed_members / row.total_members) * 100).toFixed(2))
        : 0,
  }));

  return {
    confirmation,
    group_progress,
  };
};

export const acknowledgeGroupSubmission = async ({
  assignmentId,
  groupId,
  studentId,
}) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { assignment, eligibleGroupIds } = await getAssignmentAndCheckVisibility(
      client,
      assignmentId,
      studentId
    );

    if (assignment.target_type !== 'specific_groups') {
      throw new AppError(
        'Group acknowledgment is only supported for group assignments',
        400
      );
    }

    const memberRes = await client.query(
      `SELECT role_in_group
       FROM group_members
       WHERE group_id = $1 AND user_id = $2`,
      [groupId, studentId]
    );
    if (memberRes.rows.length === 0) {
      throw new AppError('You are not a member of this group', 403);
    }
    if (memberRes.rows[0].role_in_group !== 'leader') {
      throw new AppError(
        'Only the group leader can acknowledge group submission',
        403
      );
    }

    if (!eligibleGroupIds.includes(groupId)) {
      throw new AppError('This group is not targeted by the assignment', 400);
    }

    const existingAck = await client.query(
      `SELECT id
       FROM group_submission_acknowledgments
       WHERE assignment_id = $1 AND group_id = $2
       FOR UPDATE`,
      [assignmentId, groupId]
    );
    if (existingAck.rows.length > 0) {
      throw new AppError('Group submission is already acknowledged', 409);
    }

    const inserted = await client.query(
      `INSERT INTO group_submission_acknowledgments (assignment_id, group_id, acknowledged_by, acknowledged_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING id, assignment_id, group_id, acknowledged_by, acknowledged_at`,
      [assignmentId, groupId, studentId]
    );
    const ack = inserted.rows[0];

    const userRes = await client.query(
      `SELECT name FROM users WHERE id = $1`,
      [studentId]
    );
    const isLate =
      new Date(ack.acknowledged_at).getTime() >
      new Date(assignment.due_date).getTime();

    await client.query('COMMIT');
    return {
      ...ack,
      acknowledged_by_name: userRes.rows[0]?.name || null,
      due_date: assignment.due_date,
      is_late: isLate,
      timeliness: isLate ? 'late' : 'on_time',
    };
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      throw new AppError('Group submission is already acknowledged', 409);
    }
    throw err;
  } finally {
    client.release();
  }
};
