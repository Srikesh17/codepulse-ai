import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { runPublic, runCustom, getExecutionStatus } from '../controllers/execution.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/run', runPublic);
router.post('/custom', runCustom);
router.get('/:executionId', getExecutionStatus);

export default router;
