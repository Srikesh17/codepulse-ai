import { evaluationService } from '../services/evaluation.service.js';
import { createSubmissionSchema } from '../validators/submission.validator.js';

export async function submit(req, res, next) {
  try {
    const validated = createSubmissionSchema.parse(req.body);
    const result = await evaluationService.submitSolution({
      userId: req.user.id,
      sessionId: validated.sessionId,
      code: validated.code,
      language: validated.language,
      requestId: validated.requestId,
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getSubmission(req, res, next) {
  try {
    const result = await evaluationService.getSubmissionById(req.params.submissionId, req.user.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getSessionSubmissions(req, res, next) {
  try {
    const limit = parseInt(req.query.limit || '20', 10);
    const offset = parseInt(req.query.offset || '0', 10);
    const result = await evaluationService.getSubmissionsBySession(req.params.sessionId, req.user.id, limit, offset);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getProblemSubmissions(req, res, next) {
  try {
    const { problemId, limit = 20, offset = 0 } = req.query;
    if (!problemId) {
      return res.status(400).json({ message: 'problemId is required' });
    }
    const result = await evaluationService.getSubmissionsByProblem(req.user.id, problemId, parseInt(limit, 10), parseInt(offset, 10));
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
