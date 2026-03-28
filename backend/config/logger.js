/**
 * Winston logger configuration with structured JSON format.
 * Follows CONVENTIONS.md logging format specification.
 * @module config/logger
 */

const winston = require('winston');
const { config } = require('./env');

/**
 * Custom format that adds service name and ensures structured output.
 */
const structuredFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

/**
 * Application logger instance.
 * Logs to stdout/stderr only (container-compatible per CONVENTIONS.md).
 * @type {winston.Logger}
 */
const logger = winston.createLogger({
  level: config.logLevel,
  defaultMeta: { service: 'todo-backend' },
  format: structuredFormat,
  transports: [
    new winston.transports.Console({
      stderrLevels: ['error'],
    }),
  ],
});

module.exports = logger;
