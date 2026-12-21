import {
  addGroupMember,
  createGroup,
  getGroupById,
  listGroupsForUser,
  removeGroupMember,
  updateGroup,
} from '../services/groupService.js';
import {
  parsePositiveIntId,
  validateAddMemberInput,
  validateCreateGroupInput,
  validateUpdateGroupInput,
} from '../validators/groupValidator.js';

export const create = async (req, res, next) => {
  try {
    const { name } = validateCreateGroupInput(req.body);
    const group = await createGroup({ name, creatorId: req.user.id });
    res.status(201).json({ status: 'ok', group });
  } catch (err) {
    next(err);
  }
};

export const list = async (req, res, next) => {
  try {
    const groups = await listGroupsForUser({
      userId: req.user.id,
      role: req.user.role,
    });
    res.status(200).json({ status: 'ok', groups });
  } catch (err) {
    next(err);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const groupId = parsePositiveIntId(req.params.id, 'group ID');
    const group = await getGroupById({
      groupId,
      userId: req.user.id,
      role: req.user.role,
    });
    res.status(200).json({ status: 'ok', group });
  } catch (err) {
    next(err);
  }
};

export const update = async (req, res, next) => {
  try {
    const groupId = parsePositiveIntId(req.params.id, 'group ID');
    const { name } = validateUpdateGroupInput(req.body);
    const group = await updateGroup({
      groupId,
      userId: req.user.id,
      name,
    });
    res.status(200).json({ status: 'ok', group });
  } catch (err) {
    next(err);
  }
};

export const addMember = async (req, res, next) => {
  try {
    const groupId = parsePositiveIntId(req.params.id, 'group ID');
    const { email, student_code } = validateAddMemberInput(req.body);
    const member = await addGroupMember({
      groupId,
      actorId: req.user.id,
      email,
      student_code,
    });
    res.status(201).json({ status: 'ok', member });
  } catch (err) {
    next(err);
  }
};

export const removeMember = async (req, res, next) => {
  try {
    const groupId = parsePositiveIntId(req.params.id, 'group ID');
    const targetUserId = parsePositiveIntId(req.params.userId, 'user ID');
    await removeGroupMember({
      groupId,
      actorId: req.user.id,
      targetUserId,
    });
    res.status(200).json({
      status: 'ok',
      message: 'Member removed from group',
    });
  } catch (err) {
    next(err);
  }
};
