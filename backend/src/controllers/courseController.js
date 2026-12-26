import {
  createCourse,
  deleteCourse,
  enrollStudent,
  getCourseAnalytics,
  getCourseById,
  listCoursesForUser,
  listEnrolledStudents,
  removeEnrolledStudent,
  updateCourse,
} from '../services/courseService.js';
import {
  parsePositiveIntId,
  validateCreateCourseInput,
  validateEnrollStudentInput,
  validateUpdateCourseInput,
} from '../validators/courseValidator.js';

export const create = async (req, res, next) => {
  try {
    const input = validateCreateCourseInput(req.body);
    const course = await createCourse({
      ...input,
      professorId: req.user.id,
    });
    res.status(201).json({ status: 'ok', course });
  } catch (err) {
    next(err);
  }
};

export const list = async (req, res, next) => {
  try {
    const courses = await listCoursesForUser({
      userId: req.user.id,
      role: req.user.role,
    });
    res.status(200).json({ status: 'ok', courses });
  } catch (err) {
    next(err);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, 'course ID');
    const course = await getCourseById({
      courseId,
      userId: req.user.id,
      role: req.user.role,
    });
    res.status(200).json({ status: 'ok', course });
  } catch (err) {
    next(err);
  }
};

export const update = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, 'course ID');
    const updates = validateUpdateCourseInput(req.body);
    const course = await updateCourse({
      courseId,
      professorId: req.user.id,
      updates,
    });
    res.status(200).json({ status: 'ok', course });
  } catch (err) {
    next(err);
  }
};

export const remove = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, 'course ID');
    await deleteCourse({
      courseId,
      professorId: req.user.id,
    });
    res.status(200).json({ status: 'ok', message: 'Course deleted successfully' });
  } catch (err) {
    next(err);
  }
};

export const enroll = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, 'course ID');
    const lookup = validateEnrollStudentInput(req.body);
    const enrollment = await enrollStudent({
      courseId,
      professorId: req.user.id,
      ...lookup,
    });
    res.status(201).json({ status: 'ok', enrollment });
  } catch (err) {
    next(err);
  }
};

export const listStudents = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, 'course ID');
    const students = await listEnrolledStudents({
      courseId,
      professorId: req.user.id,
    });
    res.status(200).json({ status: 'ok', students });
  } catch (err) {
    next(err);
  }
};

export const removeStudent = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, 'course ID');
    const studentId = parsePositiveIntId(req.params.studentId, 'student ID');
    await removeEnrolledStudent({
      courseId,
      professorId: req.user.id,
      studentId,
    });
    res.status(200).json({ status: 'ok', message: 'Student removed from course' });
  } catch (err) {
    next(err);
  }
};

export const analytics = async (req, res, next) => {
  try {
    const courseId = parsePositiveIntId(req.params.id, 'course ID');
    const result = await getCourseAnalytics({
      courseId,
      professorId: req.user.id,
    });
    res.status(200).json({ status: 'ok', ...result });
  } catch (err) {
    next(err);
  }
};
