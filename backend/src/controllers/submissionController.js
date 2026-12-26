import {
  acknowledgeGroupSubmission,
  confirmSubmission,
  getStudentConfirmationStatus,
  startConfirmation,
} from '../services/submissionService.js';
import { parsePositiveIntId } from '../validators/groupValidator.js';
import { validateStartConfirmationInput } from '../validators/submissionValidator.js';

export const start = async (req, res, next) => {
  try {
    const assignmentId = parsePositiveIntId(req.params.id, 'assignment ID');
    const { group_id } = validateStartConfirmationInput(req.body);
    const { created, confirmation } = await startConfirmation({
      assignmentId,
      studentId: req.user.id,
      groupId: group_id,
    });
    res.status(created ? 201 : 200).json({
      status: 'ok',
      confirmation,
    });
  } catch (err) {
    next(err);
  }
};

export const confirm = async (req, res, next) => {
  try {
    const assignmentId = parsePositiveIntId(req.params.id, 'assignment ID');
    const confirmation = await confirmSubmission({
      assignmentId,
      studentId: req.user.id,
    });
    res.status(200).json({
      status: 'ok',
      confirmation,
    });
  } catch (err) {
    next(err);
  }
};

export const getStatus = async (req, res, next) => {
  try {
    const assignmentId = parsePositiveIntId(req.params.id, 'assignment ID');
    const result = await getStudentConfirmationStatus({
      assignmentId,
      studentId: req.user.id,
    });
    res.status(200).json({
      status: 'ok',
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

export const acknowledgeGroup = async (req, res, next) => {
  try {
    const assignmentId = parsePositiveIntId(req.params.id, 'assignment ID');
    const groupId = parsePositiveIntId(req.params.groupId, 'group ID');
    const acknowledgment = await acknowledgeGroupSubmission({
      assignmentId,
      groupId,
      studentId: req.user.id,
    });
    res.status(201).json({
      status: 'ok',
      acknowledgment,
    });
  } catch (err) {
    next(err);
  }
};
