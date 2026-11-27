import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { getRecommendations } from '../controllers/recommendation.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', getRecommendations);

export default router;