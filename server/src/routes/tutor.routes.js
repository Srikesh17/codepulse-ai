import { Router } from 'express';
import { requireAuth, verifyCsrfProtection } from '../middleware/auth.middleware.js';
import { requestHint, getHistory } from '../controllers/tutor.controller.js';
import { tutorPerMinuteLimiter, tutorDailyQuotaMiddleware } from '../middleware/tutorRateLimit.middleware.js';

const router = Router();

router.use(requireAuth);

router.post(
  '/hint',
  verifyCsrfProtection,
  tutorPerMinuteLimiter,
  tutorDailyQuotaMiddleware,
  requestHint
);

router.get('/sessions/:sessionId/history', getHistory);

export default router;
