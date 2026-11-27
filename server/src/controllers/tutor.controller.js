import { tutorService } from '../services/tutor.service.js';
import { askHintSchema } from '../validators/tutor.validator.js';

export const requestHint = async (req, res, next) => {
  try {
    const parsed = askHintSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid hint request payload.',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { sessionId, message, code, hintLevel, mode, requestId } = parsed.data;

    const result = await tutorService.requestHint({
      userId: req.user.id,
      sessionId,
      message,
      code,
      hintLevel,
      mode,
      requestId,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const getHistory = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const result = await tutorService.getSessionHistory({
      userId: req.user.id,
      sessionId,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};
