const logger = require('../utils/logger');

/**
 * Middleware to log incoming requests and outgoing responses.
 * Includes correlation ID, method, path, status code, and response time
 * per the logging format in CONVENTIONS.md.
 */
const requestLogger = (req, res, next) => {
  const startTime = Date.now();

  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    const logData = {
      correlationId: req.correlationId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      responseTime,
    };

    if (res.statusCode >= 500) {
      logger.error('Request failed', logData);
    } else if (res.statusCode >= 400) {
      logger.warn('Client error', logData);
    } else {
      logger.info('Request processed', logData);
    }
  });

  next();
};

module.exports = requestLogger;
