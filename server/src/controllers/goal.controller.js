import { learningGoalService } from '../services/learningGoal.service.js';
import { goalUpdateSchema } from '../validators/analytics.validator.js';

export async function getGoals(req, res, next) {
  try {
    const data = await learningGoalService.getGoalsWithProgress(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateGoals(req, res, next) {
  try {
    const parsed = goalUpdateSchema.parse(req.body);
    const data = await learningGoalService.updateGoals(req.user.id, parsed);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}