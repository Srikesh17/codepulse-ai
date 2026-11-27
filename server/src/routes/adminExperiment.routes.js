import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireAdmin } from '../middleware/admin.middleware.js';
import { getAdminResults } from '../controllers/experiment.controller.js';
import { experimentRepository } from '../repositories/experiment.repository.js';

const router = Router();
router.use(requireAuth);
router.use(requireAdmin);

router.get('/experiments', async (req, res, next) => {
  try {
    const list = await experimentRepository.getAllExperiments();
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

router.post('/experiments', async (req, res, next) => {
  try {
    const { experimentKey, name, hypothesis, primaryMetric, configuration } = req.body;
    const created = await experimentRepository.createExperiment({
      experimentKey,
      name,
      hypothesis,
      primaryMetric,
      configuration,
    });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/experiments/:experimentId/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const updated = await experimentRepository.updateStatus(req.params.experimentId, status);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/experiments/:experimentId/results', getAdminResults);

export default router;