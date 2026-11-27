import { experimentService } from '../services/experiment.service.js';
import { experimentAnalysisService } from '../services/experimentAnalysis.service.js';
import { experimentEnrollSchema } from '../validators/analytics.validator.js';

export async function getAvailable(req, res, next) {
  try {
    const data = await experimentService.getAvailableExperiments(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function enroll(req, res, next) {
  try {
    const { experimentId } = req.params;
    const { consentAccepted } = experimentEnrollSchema.parse(req.body);
    const data = await experimentService.enrollUser({
      userId: req.user.id,
      experimentId,
      consentAccepted,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getAssignment(req, res, next) {
  try {
    const { experimentId } = req.params;
    const data = await experimentService.getUserAssignment({
      userId: req.user.id,
      experimentId,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function withdraw(req, res, next) {
  try {
    const { experimentId } = req.params;
    const data = await experimentService.withdrawUser({
      userId: req.user.id,
      experimentId,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getAdminResults(req, res, next) {
  try {
    const { experimentId } = req.params;
    const data = await experimentAnalysisService.getExperimentResults(experimentId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}