import crypto from 'crypto';

export function requestLogger(req, res, next) {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);

  const start = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - start;
    if (process.env.NODE_ENV !== 'test') {
      const logData = {
        requestId,
        method: req.method,
        path: req.originalUrl || req.url,
        status: res.statusCode,
        durationMs,
        timestamp: new Date().toISOString(),
      };
      if (res.statusCode >= 400) {
        logData.error = res.statusMessage;
      }
      console.log(JSON.stringify(logData));
    }
  });

  next();
}
