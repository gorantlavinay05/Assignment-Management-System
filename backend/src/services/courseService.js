import { getClient, query } from '../config/db.js';
import AppError from '../utils/appError.js';

const toPercentage = (confirmed, total) =>
  total > 0 ? Number(((confirmed / total) * 100).toFixed(2)) : 0;

const assertCourseExistsAndOwned = async (dbClientOrQuery, courseId, professorId) => {
  const exec = dbClientOrQuery.query
    ? dbClientOrQuery.query.bind(dbClientOrQuery)
    : query;

  const { rows } = await exec(
    `SELECT id, code, title, description, professor_id, created_at, updated_at
     FROM courses
     WHERE id = $1`,
    [courseId]
  );

  if (rows.length === 0) {
    throw new AppError('Course not found', 404);
  }

  const course = rows[0];
  if (course.professor_id !== professorId) {
    throw new AppError('Only the course professor can manage this course', 403);
  }
  return course;
};

export const createCourse = async ({ code, title, description, professorId }) => {
  try {
    const { rows } = await query(
      `INSERT INTO courses (code, title, description, professor_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, code, title, description, professor_id, created_at, updated_at`,
      [code, title, description, professorId]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError('A course with this code already exists', 409);
    }
    throw err;
  }
};

export const listCoursesForUser = async ({ userId, role }) => {
  if (role === 'admin') {
    const { rows } = await query(
      `SELECT c.id,
              c.code,
              c.title,
              c.description,
              c.professor_id,
              u.name AS professor_name,
              c.created_at,
              c.updated_at,
              COUNT(DISTINCT ce.student_id)::int AS enrolled_students_count,
              COUNT(DISTINCT a.id)::int AS assignments_count
       FROM courses c
       JOIN users u ON u.id = c.professor_id
       LEFT JOIN course_enrollments ce ON ce.course_id = c.id
       LEFT JOIN assignments a ON a.course_id = c.id
       WHERE c.professor_id = $1
       GROUP BY c.id, u.name
       ORDER BY c.created_at DESC`,
      [userId]
    );
    return rows;
  }

  const { rows } = await query(
    `SELECT c.id,
            c.code,
            c.title,
            c.description,
            c.professor_id,
            u.name AS professor_name,
            ce_me.enrolled_at,
            c.created_at,
            c.updated_at,
            COUNT(DISTINCT a.id) FILTER (
              WHERE a.target_type = 'all_students'
                 OR EXISTS (
                   SELECT 1
                   FROM assignment_targets at
                   JOIN group_members gm ON gm.group_id = at.group_id
                   WHERE at.assignment_id = a.id AND gm.user_id = $1
                 )
            )::int AS assignments_count
     FROM courses c
     JOIN course_enrollments ce_me ON ce_me.course_id = c.id AND ce_me.student_id = $1
     JOIN users u ON u.id = c.professor_id
     LEFT JOIN assignments a ON a.course_id = c.id
     GROUP BY c.id, u.name, ce_me.enrolled_at
     ORDER BY ce_me.enrolled_at DESC, c.created_at DESC`,
    [userId]
  );
  return rows;
};

export const getCourseById = async ({ courseId, userId, role }) => {
  const { rows } = await query(
    `SELECT c.id,
            c.code,
            c.title,
            c.description,
            c.professor_id,
            u.name AS professor_name,
            c.created_at,
            c.updated_at
     FROM courses c
     JOIN users u ON u.id = c.professor_id
     WHERE c.id = $1`,
    [courseId]
  );

  if (rows.length === 0) {
    throw new AppError('Course not found', 404);
  }
  const course = rows[0];

  if (role === 'admin') {
    if (course.professor_id !== userId) {
      throw new AppError('Only the course professor can access this course', 403);
    }

    const [studentsRes, assignmentsRes] = await Promise.all([
      query(
        `SELECT u.id, u.name, u.email, u.student_code, ce.enrolled_at
         FROM course_enrollments ce
         JOIN users u ON u.id = ce.student_id
         WHERE ce.course_id = $1
         ORDER BY ce.enrolled_at ASC, u.name ASC`,
        [courseId]
      ),
      query(
        `SELECT id, title, description, due_date, onedrive_link, target_type, course_id, created_at, updated_at
         FROM assignments
         WHERE course_id = $1
         ORDER BY due_date ASC, created_at DESC`,
        [courseId]
      ),
    ]);

    return {
      ...course,
      enrolled_students: studentsRes.rows,
      assignments: assignmentsRes.rows,
    };
  }

  const enrollmentRes = await query(
    `SELECT enrolled_at
     FROM course_enrollments
     WHERE course_id = $1 AND student_id = $2`,
    [courseId, userId]
  );
  if (enrollmentRes.rows.length === 0) {
    throw new AppError('You are not enrolled in this course', 403);
  }

  const assignmentsRes = await query(
    `SELECT a.id,
            a.title,
            a.description,
            a.due_date,
            a.onedrive_link,
            a.target_type,
            a.course_id,
            a.created_at,
            a.updated_at,
            COALESCE(sc.status, 'not_started') AS confirmation_status,
            sc.confirmed_at
     FROM assignments a
     LEFT JOIN submission_confirmations sc
       ON sc.assignment_id = a.id AND sc.student_id = $2
     WHERE a.course_id = $1
       AND (
         a.target_type = 'all_students'
         OR EXISTS (
           SELECT 1
           FROM assignment_targets at
           JOIN group_members gm ON gm.group_id = at.group_id
           WHERE at.assignment_id = a.id AND gm.user_id = $2
         )
       )
     ORDER BY a.due_date ASC, a.created_at DESC`,
    [courseId, userId]
  );

  return {
    ...course,
    enrolled_at: enrollmentRes.rows[0].enrolled_at,
    assignments: assignmentsRes.rows,
  };
};

export const updateCourse = async ({ courseId, professorId, updates }) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const existing = await assertCourseExistsAndOwned(client, courseId, professorId);

    const nextCode = updates.code ?? existing.code;
    const nextTitle = updates.title ?? existing.title;
    const nextDescription =
      updates.description !== undefined ? updates.description : existing.description;

    const { rows } = await client.query(
      `UPDATE courses
       SET code = $1,
           title = $2,
           description = $3
       WHERE id = $4
       RETURNING id, code, title, description, professor_id, created_at, updated_at`,
      [nextCode, nextTitle, nextDescription, courseId]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      throw new AppError('A course with this code already exists', 409);
    }
    throw err;
  } finally {
    client.release();
  }
};

export const deleteCourse = async ({ courseId, professorId }) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    await assertCourseExistsAndOwned(client, courseId, professorId);

    await client.query(`DELETE FROM courses WHERE id = $1`, [courseId]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const enrollStudent = async ({
  courseId,
  professorId,
  email,
  student_code,
}) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    await assertCourseExistsAndOwned(client, courseId, professorId);

    const userRes = email
      ? await client.query(
          `SELECT id, name, email, student_code, role
           FROM users
           WHERE email = $1`,
          [email]
        )
      : await client.query(
          `SELECT id, name, email, student_code, role
           FROM users
           WHERE student_code = $1`,
          [student_code]
        );

    if (userRes.rows.length === 0) {
      throw new AppError('Student account not found', 404);
    }

    const student = userRes.rows[0];
    if (student.role !== 'student') {
      throw new AppError('Only student accounts can be enrolled in a course', 400);
    }

    const insertRes = await client.query(
      `INSERT INTO course_enrollments (course_id, student_id)
       VALUES ($1, $2)
       RETURNING id, course_id, student_id, enrolled_at`,
      [courseId, student.id]
    );

    await client.query('COMMIT');
    return {
      enrollment_id: insertRes.rows[0].id,
      course_id: courseId,
      student_id: student.id,
      name: student.name,
      email: student.email,
      student_code: student.student_code,
      enrolled_at: insertRes.rows[0].enrolled_at,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      throw new AppError('Student is already enrolled in this course', 409);
    }
    throw err;
  } finally {
    client.release();
  }
};

export const listEnrolledStudents = async ({ courseId, professorId }) => {
  await assertCourseExistsAndOwned(query, courseId, professorId);

  const { rows } = await query(
    `SELECT u.id AS student_id,
            u.name,
            u.email,
            u.student_code,
            ce.enrolled_at
     FROM course_enrollments ce
     JOIN users u ON u.id = ce.student_id
     WHERE ce.course_id = $1
     ORDER BY ce.enrolled_at ASC, u.name ASC`,
    [courseId]
  );
  return rows;
};

export const removeEnrolledStudent = async ({
  courseId,
  professorId,
  studentId,
}) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    await assertCourseExistsAndOwned(client, courseId, professorId);

    const { rowCount } = await client.query(
      `DELETE FROM course_enrollments
       WHERE course_id = $1 AND student_id = $2`,
      [courseId, studentId]
    );
    if (rowCount === 0) {
      throw new AppError('Student is not enrolled in this course', 404);
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const getCourseAnalytics = async ({ courseId, professorId }) => {
  const course = await assertCourseExistsAndOwned(query, courseId, professorId);

  const summaryRes = await query(
    `WITH targeted_pairs AS (
      SELECT a.id AS assignment_id, ce.student_id
      FROM assignments a
      JOIN course_enrollments ce ON ce.course_id = a.course_id
      WHERE a.course_id = $1 AND a.target_type = 'all_students'
      UNION
      SELECT a.id AS assignment_id, gm.user_id AS student_id
      FROM assignments a
      JOIN assignment_targets at ON at.assignment_id = a.id
      JOIN group_members gm ON gm.group_id = at.group_id
      JOIN course_enrollments ce ON ce.course_id = a.course_id AND ce.student_id = gm.user_id
      WHERE a.course_id = $1 AND a.target_type = 'specific_groups'
    )
    SELECT
      (SELECT COUNT(*)::int FROM course_enrollments WHERE course_id = $1) AS total_enrolled_students,
      (SELECT COUNT(*)::int FROM assignments WHERE course_id = $1) AS total_assignments,
      COUNT(*)::int AS total_targeted_submissions,
      COUNT(*) FILTER (WHERE sc.status = 'confirmed')::int AS confirmed_submissions,
      COUNT(*) FILTER (WHERE sc.status IS DISTINCT FROM 'confirmed')::int AS pending_submissions
    FROM targeted_pairs tp
    LEFT JOIN submission_confirmations sc
      ON sc.assignment_id = tp.assignment_id AND sc.student_id = tp.student_id`,
    [courseId]
  );

  const row = summaryRes.rows[0];
  return {
    course: {
      id: course.id,
      code: course.code,
      title: course.title,
    },
    analytics: {
      ...row,
      completion_percentage: toPercentage(
        row.confirmed_submissions,
        row.total_targeted_submissions
      ),
    },
  };
};
