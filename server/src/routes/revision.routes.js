import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getDue,
  getUpcoming,
  startRevision,
  finishRevision,
  getHistory,
  getSummary,
} from '../controllers/revision.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/due', getDue);
router.get('/upcoming', getUpcoming);
router.get('/history', getHistory);
router.get('/summary', getSummary);
router.post('/:scheduleId/start', startRevision);
router.post('/attempts/:attemptId/finish', finishRevision);

export default router;