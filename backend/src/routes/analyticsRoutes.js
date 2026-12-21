import { Router } from 'express';
import {
  assignmentDetail,
  assignments,
  groups,
  overview,
  students,
} from '../controllers/analyticsController.js';
import { authenticate, authorizeRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate, authorizeRole('admin'));

router.get('/overview', overview);
router.get('/assignments', assignments);
router.get('/assignments/:id', assignmentDetail);
router.get('/groups', groups);
router.get('/students', students);

export default router;
