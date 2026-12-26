import {
  createAssignment,
  getAssignmentById,
  listAssignments,
  updateAssignment,
} from '../services/assignmentService.js';
import {
  validateCreateAssignmentInput,
  validateUpdateAssignmentInput,
} from '../validators/assignmentValidator.js';
import { parsePositiveIntId } from '../validators/groupValidator.js';

export const create = async (req, res, next) => {
  try {
    const input = validateCreateAssignmentInput(req.body);
    const assignment = await createAssignment({
      ...input,
      creatorId: req.user.id,
    });
    res.status(201).json({ status: 'ok', assignment });
  } catch (err) {
    next(err);
  }
};

export const list = async (req, res, next) => {
  try {
    const courseId =
      req.query.course_id !== undefined && req.query.course_id !== ''
        ? parsePositiveIntId(req.query.course_id, 'course ID')
        : null;
    const assignments = await listAssignments({
      userId: req.user.id,
      role: req.user.role,
      courseId,
    });
    res.status(200).json({ status: 'ok', assignments });
  } catch (err) {
    next(err);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const assignmentId = parsePositiveIntId(req.params.id, 'assignment ID');
    const assignment = await getAssignmentById({
      assignmentId,
      userId: req.user.id,
      role: req.user.role,
    });
    res.status(200).json({ status: 'ok', assignment });
  } catch (err) {
    next(err);
  }
};

export const update = async (req, res, next) => {
  try {
    const assignmentId = parsePositiveIntId(req.params.id, 'assignment ID');
    const updates = validateUpdateAssignmentInput(req.body);
    const assignment = await updateAssignment({
      assignmentId,
      updaterId: req.user.id,
      updates,
    });
    res.status(200).json({ status: 'ok', assignment });
  } catch (err) {
    next(err);
  }
};
