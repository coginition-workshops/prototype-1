/**
 * Centralized error handling middleware.
 * Formats all errors using the standard error response format from CONVENTIONS.md.
 * Never exposes stack traces to API clients.
 * @module middleware/errorHandler
 */

const logger = require('../config/logger');
const { AppError } = require('../utils/errors');

/**
 * Express error-handling middleware.
 * Catches all errors and returns standardized JSON responses.
 * Logs errors with stack traces server-side only.
 * @param {Error} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
function errorHandler(err, req, res, _next) {
  const correlationId = req.correlationId || 'unknown';

  if (err instanceof AppError) {
    logger.error({
      message: err.message,
      correlationId,
      errorCode: err.code,
      statusCode: err.statusCode,
      path: req.originalUrl,
      method: req.method,
      stack: err.stack,
    });

    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
  }

  // Unexpected errors — never expose details to client
  logger.error({
    message: err.message || 'Unexpected server error',
    correlationId,
    errorCode: 'INTERNAL_ERROR',
    statusCode: 500,
    path: req.originalUrl,
    method: req.method,
    stack: err.stack,
  });

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      details: [],
    },
  });
}

module.exports = { errorHandler };
