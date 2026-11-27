import { recommendationService } from '../services/recommendation.service.js';

export async function getRecommendations(req, res, next) {
  try {
    const limit = parseInt(req.query.limit, 10) || 5;
    const data = await recommendationService.getRecommendations(req.user.id, limit);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}