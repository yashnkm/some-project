'use strict';

const { AppError } = require('../utils/http-error');

/** 404 handler for unmatched routes. */
function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Not found', path: req.originalUrl });
}

/**
 * Central error handler. Must have four parameters for Express to treat it as
 * error middleware. Produces a consistent JSON error shape and the right status
 * code; unexpected errors become a 500 without leaking internals.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Prisma "record not found" on delete/update.
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Resource not found' });
  }

  console.error('[unhandled error]', err);
  res.status(500).json({ error: 'Internal server error' });
}

module.exports = { notFoundHandler, errorHandler };
