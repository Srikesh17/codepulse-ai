import { analyticsService } from '../services/analytics.service.js';
import { weeklyReportService } from '../services/weeklyReport.service.js';
import { learningEventService } from '../services/learningEvent.service.js';
import { analyticsExportService } from '../services/analyticsExport.service.js';
import { analyticsRangeSchema, heartbeatSchema } from '../validators/analytics.validator.js';

export async function getOverview(req, res, next) {
  try {
    const { range } = analyticsRangeSchema.parse(req.query);
    const data = await analyticsService.getOverview(req.user.id, range);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getTopics(req, res, next) {
  try {
    const { range } = analyticsRangeSchema.parse(req.query);
    const data = await analyticsService.getTopics(req.user.id, range);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getTrends(req, res, next) {
  try {
    const days = parseInt(req.query.days, 10) || 30;
    const data = await analyticsService.getTrends(req.user.id, days);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getWeeklyReport(req, res, next) {
  try {
    const data = await weeklyReportService.getWeeklyReport(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function recordHeartbeat(req, res, next) {
  try {
    const { sessionId } = heartbeatSchema.parse(req.body);
    const result = await learningEventService.recordHeartbeat({
      userId: req.user.id,
      sessionId,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function exportData(req, res, next) {
  try {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const range = req.query.range || '30d';
    const result = await analyticsExportService.exportUserData(req.user.id, format, range);

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.send(result.data);
  } catch (err) {
    next(err);
  }
}