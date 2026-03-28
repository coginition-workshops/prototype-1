const winston = require('winston');

/**
 * Structured JSON logger configured per CONVENTIONS.md.
 * Outputs to stdout/stderr for container compatibility.
 * Always includes service name and timestamp.
 */
const logger = winston.createLogger({
  level: process.env.TODO_APP_LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'todo-backend' },
  transports: [
    new winston.transports.Console({
      stderrLevels: ['error'],
    }),
  ],
});

module.exports = logger;
