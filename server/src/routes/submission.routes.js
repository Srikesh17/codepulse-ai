import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { submit, getSubmission, getSessionSubmissions, getProblemSubmissions } from '../controllers/submission.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/', submit);
router.get('/session/:sessionId', getSessionSubmissions);
router.get('/:submissionId', getSubmission);
router.get('/', getProblemSubmissions);

export default router;
