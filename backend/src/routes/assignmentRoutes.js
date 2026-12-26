import { Router } from 'express';
import {
  create,
  getOne,
  list,
  update,
} from '../controllers/assignmentController.js';
import {
  acknowledgeGroup,
  confirm,
  getStatus,
  start,
} from '../controllers/submissionController.js';
import { authenticate, authorizeRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.post('/', authorizeRole('admin'), create);
router.get('/', list);
router.get('/:id', getOne);
router.patch('/:id', authorizeRole('admin'), update);

router.post('/:id/confirmation/start', authorizeRole('student'), start);
router.post('/:id/confirmation/confirm', authorizeRole('student'), confirm);
router.get('/:id/confirmation', authorizeRole('student'), getStatus);
router.post('/:id/groups/:groupId/acknowledge', authorizeRole('student'), acknowledgeGroup);

export default router;
