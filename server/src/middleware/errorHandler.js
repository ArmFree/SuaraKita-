import crypto from 'node:crypto';

export function attachRequestId(req, res, next) {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}`,
    requestId: req.requestId,
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error(`[ERROR ${req.requestId}]`, err.message);
  }

  res.status(statusCode).json({
    success: false,
    message: isServerError
      ? 'Terjadi kesalahan internal pada server.'
      : err.message || 'Permintaan tidak valid.',
    requestId: req.requestId,
  });
}
