import { revisionService } from '../services/revision.service.js';
import { revisionFinishSchema } from '../validators/analytics.validator.js';

export async function getDue(req, res, next) {
  try {
    const data = await revisionService.getDueRevisions(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getUpcoming(req, res, next) {
  try {
    const data = await revisionService.getUpcomingRevisions(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function startRevision(req, res, next) {
  try {
    const { scheduleId } = req.params;
    const data = await revisionService.startRevision({
      userId: req.user.id,
      scheduleId,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function finishRevision(req, res, next) {
  try {
    const { attemptId } = req.params;
    const parsed = revisionFinishSchema.parse(req.body || {});
    const data = await revisionService.finishRevision({
      userId: req.user.id,
      attemptId,
      manualOutcome: parsed.outcome || null,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getHistory(req, res, next) {
  try {
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = parseInt(req.query.offset, 10) || 0;
    const data = await revisionService.getRevisionHistory(req.user.id, limit, offset);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getSummary(req, res, next) {
  try {
    const data = await revisionService.getRevisionSummary(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}