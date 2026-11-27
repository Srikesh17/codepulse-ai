import { Router } from 'express';
import { requireAuth, verifyCsrfProtection } from '../middleware/auth.middleware.js';
import {
  startSession,
  getSessions,
  getSession,
  saveDraft,
  createAttempt,
  getAttempts,
} from '../controllers/session.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/', verifyCsrfProtection, startSession);

router.get('/', getSessions);

router.get('/:sessionId', getSession);

router.put('/:sessionId/draft', verifyCsrfProtection, saveDraft);

router.post('/:sessionId/attempts', verifyCsrfProtection, createAttempt);

router.get('/:sessionId/attempts', getAttempts);

export default router;
