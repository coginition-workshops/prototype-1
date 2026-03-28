/**
 * Request logging middleware using winston.
 * Logs every request with structured JSON format per CONVENTIONS.md.
 * @module middleware/requestLogger
 */

const crypto = require('crypto');
const logger = require('../config/logger');

/**
 * Assigns a correlationId to each request and logs request lifecycle.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function requestLogger(req, res, next) {
  const correlationId = req.headers['x-correlation-id'] || crypto.randomUUID();
  req.correlationId = correlationId;
  res.setHeader('X-Correlation-Id', correlationId);

  const startTime = Date.now();

  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    const logData = {
      message: 'Request processed',
      correlationId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      responseTime,
      userAgent: req.get('user-agent'),
      ip: req.ip,
    };

    if (res.statusCode >= 500) {
      logger.error(logData);
    } else if (res.statusCode >= 400) {
      logger.warn(logData);
    } else {
      logger.info(logData);
    }
  });

  next();
}

module.exports = { requestLogger };
