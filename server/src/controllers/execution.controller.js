import { executionService } from '../services/execution.service.js';
import { runExecutionSchema, customExecutionSchema } from '../validators/execution.validator.js';

export async function runPublic(req, res, next) {
  try {
    const validated = runExecutionSchema.parse(req.body);
    const result = await executionService.runPublicTests({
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

export async function runCustom(req, res, next) {
  try {
    const validated = customExecutionSchema.parse(req.body);
    const result = await executionService.runCustomTest({
      userId: req.user.id,
      sessionId: validated.sessionId,
      code: validated.code,
      inputArgs: validated.inputArgs,
      language: validated.language,
      requestId: validated.requestId,
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getExecutionStatus(req, res, next) {
  try {
    const result = await executionService.getExecutionById(req.params.executionId, req.user.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
