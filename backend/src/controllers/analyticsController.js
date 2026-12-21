import {
  getAssignmentAnalyticsDetail,
  getAssignmentAnalyticsList,
  getGroupAnalytics,
  getOverviewAnalytics,
  getStudentAnalytics,
} from '../services/analyticsService.js';
import { parsePositiveIntId } from '../validators/groupValidator.js';

export const overview = async (req, res, next) => {
  try {
    const data = await getOverviewAnalytics();
    res.status(200).json({ status: 'ok', analytics: data });
  } catch (err) {
    next(err);
  }
};

export const assignments = async (req, res, next) => {
  try {
    const data = await getAssignmentAnalyticsList();
    res.status(200).json({ status: 'ok', assignments: data });
  } catch (err) {
    next(err);
  }
};

export const assignmentDetail = async (req, res, next) => {
  try {
    const assignmentId = parsePositiveIntId(req.params.id, 'assignment ID');
    const data = await getAssignmentAnalyticsDetail(assignmentId);
    res.status(200).json({ status: 'ok', ...data });
  } catch (err) {
    next(err);
  }
};

export const groups = async (req, res, next) => {
  try {
    const data = await getGroupAnalytics();
    res.status(200).json({ status: 'ok', groups: data });
  } catch (err) {
    next(err);
  }
};

export const students = async (req, res, next) => {
  try {
    const data = await getStudentAnalytics();
    res.status(200).json({ status: 'ok', students: data });
  } catch (err) {
    next(err);
  }
};
