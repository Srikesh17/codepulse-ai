import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getAvailable,
  enroll,
  getAssignment,
  withdraw,
} from '../controllers/experiment.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/available', getAvailable);
router.get('/:experimentId/assignment', getAssignment);
router.post('/:experimentId/enroll', enroll);
router.post('/:experimentId/withdraw', withdraw);

export default router;