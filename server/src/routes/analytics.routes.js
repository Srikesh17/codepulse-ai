import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getOverview,
  getTopics,
  getTrends,
  getWeeklyReport,
  recordHeartbeat,
  exportData,
} from '../controllers/analytics.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/overview', getOverview);
router.get('/topics', getTopics);
router.get('/trends', getTrends);
router.get('/weekly-report', getWeeklyReport);
router.post('/heartbeat', recordHeartbeat);
router.get('/export', exportData);

export default router;