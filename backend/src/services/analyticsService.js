import { query } from '../config/db.js';
import AppError from '../utils/appError.js';

const toPercentage = (confirmed, total) =>
  total > 0 ? Number(((confirmed / total) * 100).toFixed(2)) : 0;

export const getOverviewAnalytics = async () => {
  const { rows } = await query(`
    WITH targeted_pairs AS (
      SELECT a.id AS assignment_id, a.due_date, u.id AS student_id
      FROM assignments a
      JOIN users u ON u.role = 'student'
      WHERE a.target_type = 'all_students'
        AND (
          a.course_id IS NULL
          OR EXISTS (
            SELECT 1 FROM course_enrollments ce
            WHERE ce.course_id = a.course_id AND ce.student_id = u.id
          )
        )
      UNION
      SELECT a.id AS assignment_id, a.due_date, gm.user_id AS student_id
      FROM assignments a
      JOIN assignment_targets at ON at.assignment_id = a.id
      JOIN group_members gm ON gm.group_id = at.group_id
      JOIN users u ON u.id = gm.user_id AND u.role = 'student'
      WHERE a.target_type = 'specific_groups'
        AND (
          a.course_id IS NULL
          OR EXISTS (
            SELECT 1 FROM course_enrollments ce
            WHERE ce.course_id = a.course_id AND ce.student_id = u.id
          )
        )
    )
    SELECT
      (SELECT COUNT(*)::int FROM assignments) AS total_assignments,
      COUNT(DISTINCT tp.student_id)::int AS total_students_targeted,
      COUNT(*)::int AS total_targeted_submissions,
      COUNT(*) FILTER (WHERE sc.status = 'confirmed')::int AS total_confirmed,
      COUNT(*) FILTER (WHERE sc.status IS DISTINCT FROM 'confirmed')::int AS total_pending,
      COUNT(*) FILTER (WHERE sc.status = 'confirmed' AND sc.confirmed_at <= tp.due_date)::int AS on_time_confirmations,
      COUNT(*) FILTER (WHERE sc.status = 'confirmed' AND sc.confirmed_at > tp.due_date)::int AS late_confirmations
    FROM targeted_pairs tp
    LEFT JOIN submission_confirmations sc
      ON sc.assignment_id = tp.assignment_id AND sc.student_id = tp.student_id
  `);

  const row = rows[0];
  return {
    ...row,
    confirmation_percentage: toPercentage(
      row.total_confirmed,
      row.total_targeted_submissions
    ),
  };
};

export const getAssignmentAnalyticsList = async () => {
  const { rows } = await query(`
    WITH targeted_pairs AS (
      SELECT a.id AS assignment_id, u.id AS student_id
      FROM assignments a
      JOIN users u ON u.role = 'student'
      WHERE a.target_type = 'all_students'
        AND (
          a.course_id IS NULL
          OR EXISTS (
            SELECT 1 FROM course_enrollments ce
            WHERE ce.course_id = a.course_id AND ce.student_id = u.id
          )
        )
      UNION
      SELECT a.id AS assignment_id, gm.user_id AS student_id
      FROM assignments a
      JOIN assignment_targets at ON at.assignment_id = a.id
      JOIN group_members gm ON gm.group_id = at.group_id
      JOIN users u ON u.id = gm.user_id AND u.role = 'student'
      WHERE a.target_type = 'specific_groups'
        AND (
          a.course_id IS NULL
          OR EXISTS (
            SELECT 1 FROM course_enrollments ce
            WHERE ce.course_id = a.course_id AND ce.student_id = u.id
          )
        )
    )
    SELECT
      a.id AS assignment_id,
      a.title,
      a.due_date,
      a.target_type,
      COUNT(tp.student_id)::int AS total_targeted_students,
      COUNT(tp.student_id) FILTER (WHERE sc.status = 'confirmed')::int AS confirmed_count,
      COUNT(tp.student_id) FILTER (WHERE sc.status IS DISTINCT FROM 'confirmed')::int AS pending_count,
      COUNT(tp.student_id) FILTER (WHERE sc.status = 'confirmed' AND sc.confirmed_at <= a.due_date)::int AS on_time_count,
      COUNT(tp.student_id) FILTER (WHERE sc.status = 'confirmed' AND sc.confirmed_at > a.due_date)::int AS late_count
    FROM assignments a
    LEFT JOIN targeted_pairs tp ON tp.assignment_id = a.id
    LEFT JOIN submission_confirmations sc
      ON sc.assignment_id = a.id AND sc.student_id = tp.student_id
    GROUP BY a.id
    ORDER BY a.due_date ASC, a.created_at DESC
  `);

  return rows.map((row) => ({
    ...row,
    confirmation_percentage: toPercentage(
      row.confirmed_count,
      row.total_targeted_students
    ),
  }));
};

export const getAssignmentAnalyticsDetail = async (assignmentId) => {
  const assignmentRes = await query(
    `SELECT id, title, description, due_date, onedrive_link, target_type, course_id, created_at
     FROM assignments
     WHERE id = $1`,
    [assignmentId]
  );

  if (assignmentRes.rows.length === 0) {
    throw new AppError('Assignment not found', 404);
  }
  const assignment = assignmentRes.rows[0];

  const studentsRes = await query(
    `WITH targeted_students AS (
      SELECT DISTINCT u.id, u.name, u.email, u.student_code
      FROM users u
      WHERE u.role = 'student'
        AND (
          $4::int IS NULL
          OR EXISTS (
            SELECT 1 FROM course_enrollments ce
            WHERE ce.course_id = $4::int AND ce.student_id = u.id
          )
        )
        AND (
          $2::varchar = 'all_students'
          OR EXISTS (
            SELECT 1
            FROM assignment_targets at
            JOIN group_members gm ON gm.group_id = at.group_id
            WHERE at.assignment_id = $1 AND gm.user_id = u.id
          )
        )
    )
    SELECT ts.id AS student_id,
           ts.name,
           ts.email,
           ts.student_code,
           CASE
             WHEN sc.status = 'confirmed' THEN 'confirmed'
             WHEN EXISTS (
               SELECT 1
               FROM assignment_targets at
               JOIN group_members gm ON gm.group_id = at.group_id
               JOIN group_submission_acknowledgments gsa
                 ON gsa.assignment_id = $1 AND gsa.group_id = at.group_id
               WHERE at.assignment_id = $1 AND gm.user_id = ts.id
             ) THEN 'confirmed'
             ELSE COALESCE(sc.status, 'not_started')
           END AS status,
           sc.step1_initiated_at,
           COALESCE(
             sc.confirmed_at,
             (
               SELECT MIN(gsa.acknowledged_at)
               FROM assignment_targets at
               JOIN group_members gm ON gm.group_id = at.group_id
               JOIN group_submission_acknowledgments gsa
                 ON gsa.assignment_id = $1 AND gsa.group_id = at.group_id
               WHERE at.assignment_id = $1 AND gm.user_id = ts.id
             )
           ) AS confirmed_at,
           CASE
             WHEN sc.status = 'confirmed' AND sc.confirmed_at > $3::timestamptz THEN true
             WHEN sc.status IS DISTINCT FROM 'confirmed' AND EXISTS (
               SELECT 1
               FROM assignment_targets at
               JOIN group_members gm ON gm.group_id = at.group_id
               JOIN group_submission_acknowledgments gsa
                 ON gsa.assignment_id = $1 AND gsa.group_id = at.group_id
               WHERE at.assignment_id = $1 AND gm.user_id = ts.id AND gsa.acknowledged_at > $3::timestamptz
             ) THEN true
             ELSE false
           END AS is_late
    FROM targeted_students ts
    LEFT JOIN submission_confirmations sc
      ON sc.assignment_id = $1 AND sc.student_id = ts.id
    ORDER BY ts.name ASC`,
    [assignmentId, assignment.target_type, assignment.due_date, assignment.course_id]
  );

  const groupsRes = await query(
    `SELECT g.id AS group_id,
            g.name AS group_name,
            BOOL_OR(gsa.id IS NOT NULL) AS acknowledged,
            MAX(gsa.acknowledged_at) AS acknowledged_at,
            COUNT(DISTINCT gm.user_id)::int AS member_count,
            COUNT(DISTINCT CASE WHEN sc.status = 'confirmed' OR gsa.id IS NOT NULL THEN gm.user_id END)::int AS confirmed_count,
            COUNT(DISTINCT CASE
              WHEN (sc.status = 'confirmed' AND sc.confirmed_at <= $3::timestamptz)
                OR (sc.status IS DISTINCT FROM 'confirmed' AND gsa.id IS NOT NULL AND gsa.acknowledged_at <= $3::timestamptz)
              THEN gm.user_id
            END)::int AS on_time_count,
            COUNT(DISTINCT CASE
              WHEN (sc.status = 'confirmed' AND sc.confirmed_at > $3::timestamptz)
                OR (sc.status IS DISTINCT FROM 'confirmed' AND gsa.id IS NOT NULL AND gsa.acknowledged_at > $3::timestamptz)
              THEN gm.user_id
            END)::int AS late_count
     FROM groups g
     LEFT JOIN group_members gm ON gm.group_id = g.id
     LEFT JOIN group_submission_acknowledgments gsa
       ON gsa.assignment_id = $1 AND gsa.group_id = g.id
     LEFT JOIN submission_confirmations sc
       ON sc.assignment_id = $1 AND sc.student_id = gm.user_id
     WHERE $2::varchar = 'all_students'
        OR EXISTS (
          SELECT 1 FROM assignment_targets at
          WHERE at.assignment_id = $1 AND at.group_id = g.id
        )
     GROUP BY g.id, g.name
     ORDER BY g.name ASC`,
    [assignmentId, assignment.target_type, assignment.due_date]
  );

  const studentStatuses = studentsRes.rows;
  const totalTargeted = studentStatuses.length;
  const confirmedCount = studentStatuses.filter((s) => s.status === 'confirmed').length;
  const onTimeCount = studentStatuses.filter((s) => s.status === 'confirmed' && !s.is_late).length;
  const lateCount = studentStatuses.filter((s) => s.status === 'confirmed' && s.is_late).length;

  return {
    assignment,
    summary: {
      total_targeted_students: totalTargeted,
      confirmed_count: confirmedCount,
      pending_count: totalTargeted - confirmedCount,
      on_time_count: onTimeCount,
      late_count: lateCount,
      confirmation_percentage: toPercentage(confirmedCount, totalTargeted),
    },
    group_breakdown: groupsRes.rows.map((g) => ({
      ...g,
      pending_count: g.member_count - g.confirmed_count,
      confirmation_percentage: toPercentage(g.confirmed_count, g.member_count),
    })),
    student_statuses: studentStatuses,
  };
};

export const getGroupAnalytics = async () => {
  const { rows } = await query(`
    WITH group_assignments AS (
      SELECT g.id AS group_id, a.id AS assignment_id, a.due_date
      FROM groups g
      JOIN assignments a
        ON a.target_type = 'all_students'
        OR EXISTS (
          SELECT 1 FROM assignment_targets at
          WHERE at.assignment_id = a.id AND at.group_id = g.id
        )
    )
    SELECT
      g.id AS group_id,
      g.name AS group_name,
      COUNT(DISTINCT gm.user_id)::int AS member_count,
      COUNT(DISTINCT ga.assignment_id)::int AS applicable_assignments_count,
      COUNT(DISTINCT (ga.assignment_id, gm.user_id))::int AS expected_confirmations,
      COUNT(DISTINCT CASE WHEN sc.status = 'confirmed' THEN (ga.assignment_id, gm.user_id) END)::int AS confirmed_count,
      COUNT(DISTINCT CASE WHEN sc.status = 'confirmed' AND sc.confirmed_at <= ga.due_date THEN (ga.assignment_id, gm.user_id) END)::int AS on_time_count,
      COUNT(DISTINCT CASE WHEN sc.status = 'confirmed' AND sc.confirmed_at > ga.due_date THEN (ga.assignment_id, gm.user_id) END)::int AS late_count
    FROM groups g
    LEFT JOIN group_members gm ON gm.group_id = g.id
    LEFT JOIN group_assignments ga ON ga.group_id = g.id
    LEFT JOIN submission_confirmations sc
      ON sc.assignment_id = ga.assignment_id AND sc.student_id = gm.user_id
    GROUP BY g.id, g.name
    ORDER BY g.name ASC
  `);

  return rows.map((row) => ({
    ...row,
    pending_count: row.expected_confirmations - row.confirmed_count,
    confirmation_percentage: toPercentage(
      row.confirmed_count,
      row.expected_confirmations
    ),
  }));
};

export const getStudentAnalytics = async () => {
  const { rows } = await query(`
    WITH targeted_pairs AS (
      SELECT a.id AS assignment_id, a.due_date, u.id AS student_id
      FROM assignments a
      JOIN users u ON u.role = 'student'
      WHERE a.target_type = 'all_students'
        AND (
          a.course_id IS NULL
          OR EXISTS (
            SELECT 1 FROM course_enrollments ce
            WHERE ce.course_id = a.course_id AND ce.student_id = u.id
          )
        )
      UNION
      SELECT a.id AS assignment_id, a.due_date, gm.user_id AS student_id
      FROM assignments a
      JOIN assignment_targets at ON at.assignment_id = a.id
      JOIN group_members gm ON gm.group_id = at.group_id
      JOIN users u ON u.id = gm.user_id AND u.role = 'student'
      WHERE a.target_type = 'specific_groups'
        AND (
          a.course_id IS NULL
          OR EXISTS (
            SELECT 1 FROM course_enrollments ce
            WHERE ce.course_id = a.course_id AND ce.student_id = u.id
          )
        )
    )
    SELECT
      u.id AS student_id,
      u.name,
      u.email,
      u.student_code,
      COUNT(tp.assignment_id)::int AS assigned_count,
      COUNT(tp.assignment_id) FILTER (WHERE sc.status = 'confirmed')::int AS confirmed_count,
      COUNT(tp.assignment_id) FILTER (WHERE sc.status IS DISTINCT FROM 'confirmed')::int AS pending_count,
      COUNT(tp.assignment_id) FILTER (WHERE sc.status = 'confirmed' AND sc.confirmed_at <= tp.due_date)::int AS on_time_count,
      COUNT(tp.assignment_id) FILTER (WHERE sc.status = 'confirmed' AND sc.confirmed_at > tp.due_date)::int AS late_count
    FROM users u
    LEFT JOIN targeted_pairs tp ON tp.student_id = u.id
    LEFT JOIN submission_confirmations sc
      ON sc.assignment_id = tp.assignment_id AND sc.student_id = u.id
    WHERE u.role = 'student'
    GROUP BY u.id
    ORDER BY u.name ASC
  `);

  return rows.map((row) => ({
    ...row,
    confirmation_percentage: toPercentage(row.confirmed_count, row.assigned_count),
  }));
};
