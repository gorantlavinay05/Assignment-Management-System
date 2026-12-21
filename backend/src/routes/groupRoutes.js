import { Router } from 'express';
import {
  addMember,
  create,
  getOne,
  list,
  removeMember,
  update,
} from '../controllers/groupController.js';
import { authenticate, authorizeRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.post('/', authorizeRole('student'), create);
router.get('/', list);
router.get('/:id', getOne);
router.patch('/:id', authorizeRole('student'), update);
router.post('/:id/members', authorizeRole('student'), addMember);
router.delete('/:id/members/:userId', authorizeRole('student'), removeMember);

export default router;
