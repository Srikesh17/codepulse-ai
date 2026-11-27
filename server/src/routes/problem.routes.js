import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { listProblems, getProblem } from '../controllers/problem.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listProblems);

router.get('/:slug', getProblem);

export default router;
