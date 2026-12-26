import { Router } from 'express';
import {
  analytics,
  create,
  enroll,
  getOne,
  list,
  listStudents,
  remove,
  removeStudent,
  update,
} from '../controllers/courseController.js';
import { authenticate, authorizeRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.post('/', authorizeRole('admin'), create);
router.get('/', list);
router.get('/:id', getOne);
router.patch('/:id', authorizeRole('admin'), update);
router.delete('/:id', authorizeRole('admin'), remove);

router.get('/:id/students', authorizeRole('admin'), listStudents);
router.post('/:id/students', authorizeRole('admin'), enroll);
router.delete('/:id/students/:studentId', authorizeRole('admin'), removeStudent);

router.get('/:id/analytics', authorizeRole('admin'), analytics);

export default router;
