import AppError from '../utils/appError.js';

const isValidOneDriveUrl = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'drive.google.com' ||
      host === 'docs.google.com' ||
      host === '1drv.ms' ||
      host === 'onedrive.live.com' ||
      host.endsWith('.onedrive.live.com') ||
      (host.endsWith('.sharepoint.com') && host.length > '.sharepoint.com'.length)
    );
  } catch {
    return false;
  }
};

const validateTitle = (title) => {
  if (typeof title !== 'string' || title.trim().length < 2) {
    throw new AppError('Title is required (minimum 2 characters)', 400);
  }
  if (title.trim().length > 200) {
    throw new AppError('Title must not exceed 200 characters', 400);
  }
  return title.trim();
};

const validateDescription = (description) => {
  if (description === undefined || description === null) {
    return null;
  }
  if (typeof description !== 'string') {
    throw new AppError('Description must be a string', 400);
  }
  const trimmed = description.trim();
  return trimmed === '' ? null : trimmed;
};

const validateDueDate = (dueDate) => {
  if (!dueDate || typeof dueDate !== 'string') {
    throw new AppError('Valid due_date is required', 400);
  }
  const parsed = new Date(dueDate);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('Invalid due_date format', 400);
  }
  return parsed.toISOString();
};

const validateOneDriveLink = (link) => {
  if (!link || typeof link !== 'string' || !isValidOneDriveUrl(link.trim())) {
    throw new AppError(
      'Valid HTTPS Google Drive, Google Docs, OneDrive, or SharePoint URL is required',
      400
    );
  }
  return link.trim();
};

const validateTargetType = (targetType) => {
  if (targetType !== 'all_students' && targetType !== 'specific_groups') {
    throw new AppError(
      "target_type must be 'all_students' or 'specific_groups'",
      400
    );
  }
  return targetType;
};

const validateGroupIds = (groupIds) => {
  if (!Array.isArray(groupIds) || groupIds.length === 0) {
    throw new AppError(
      'At least one group ID is required for specific_groups targeting',
      400
    );
  }
  const parsedIds = groupIds.map((id) => {
    const num = Number(id);
    if (!Number.isInteger(num) || num <= 0) {
      throw new AppError('All group_ids must be positive integers', 400);
    }
    return num;
  });
  if (new Set(parsedIds).size !== parsedIds.length) {
    throw new AppError('Duplicate group_ids are not allowed', 400);
  }
  return parsedIds;
};

const validateCourseId = (rawCourseId) => {
  if (rawCourseId === undefined || rawCourseId === null || rawCourseId === '') {
    return null;
  }
  const num = Number(rawCourseId);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError('course_id must be a positive integer', 400);
  }
  return num;
};

export const validateCreateAssignmentInput = (body = {}) => {
  const title = validateTitle(body.title);
  const description = validateDescription(body.description);
  const due_date = validateDueDate(body.due_date);
  const onedrive_link = validateOneDriveLink(body.onedrive_link);
  const target_type = validateTargetType(body.target_type);
  const course_id = validateCourseId(body.course_id);

  let group_ids = [];
  if (target_type === 'specific_groups') {
    group_ids = validateGroupIds(body.group_ids);
  } else if (
    body.group_ids !== undefined &&
    Array.isArray(body.group_ids) &&
    body.group_ids.length > 0
  ) {
    throw new AppError(
      'group_ids must not be provided when target_type is all_students',
      400
    );
  }

  return {
    title,
    description,
    due_date,
    onedrive_link,
    target_type,
    group_ids,
    course_id,
  };
};

export const validateUpdateAssignmentInput = (body = {}) => {
  const updates = {};

  if (body.title !== undefined) {
    updates.title = validateTitle(body.title);
  }
  if (body.description !== undefined) {
    updates.description = validateDescription(body.description);
  }
  if (body.due_date !== undefined) {
    updates.due_date = validateDueDate(body.due_date);
  }
  if (body.onedrive_link !== undefined) {
    updates.onedrive_link = validateOneDriveLink(body.onedrive_link);
  }
  if (body.target_type !== undefined) {
    updates.target_type = validateTargetType(body.target_type);
  }
  if (body.course_id !== undefined) {
    updates.course_id = validateCourseId(body.course_id);
  }
  if (body.group_ids !== undefined) {
    if (updates.target_type === 'all_students') {
      if (Array.isArray(body.group_ids) && body.group_ids.length > 0) {
        throw new AppError(
          'group_ids must not be provided when target_type is all_students',
          400
        );
      }
      updates.group_ids = [];
    } else {
      updates.group_ids = validateGroupIds(body.group_ids);
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('At least one valid field is required for update', 400);
  }

  return updates;
};
