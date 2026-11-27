import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { getGoals, updateGoals } from '../controllers/goal.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', getGoals);
router.put('/', updateGoals);

export default router;