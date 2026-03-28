const crypto = require('crypto');

/**
 * Middleware to assign a correlation ID to each request.
 * Uses the incoming X-Correlation-ID header if present, otherwise generates a new UUID v4.
 * Attaches the ID to req.correlationId and sets the response header.
 */
const correlationId = (req, res, next) => {
  const id = req.headers['x-correlation-id'] || crypto.randomUUID();
  req.correlationId = id;
  res.setHeader('X-Correlation-ID', id);
  next();
};

module.exports = correlationId;
