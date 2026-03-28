/**
 * Environment variable validation and configuration.
 * All environment variables use the TODO_APP_ prefix per CONVENTIONS.md.
 * @module config/env
 */

const requiredInProduction = [
  'TODO_APP_JWT_SECRET',
  'TODO_APP_CORS_ORIGIN',
];

/**
 * Validates that all required environment variables are set.
 * Throws on missing required vars in production; warns in development.
 */
function validateEnv() {
  const nodeEnv = process.env.TODO_APP_NODE_ENV || 'development';
  const missing = [];

  for (const key of requiredInProduction) {
    if (!process.env[key]) {
      missing.push(key);
    }
  }

  if (missing.length > 0 && nodeEnv === 'production') {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }

  if (missing.length > 0 && nodeEnv === 'development') {
    // eslint-disable-next-line no-console
    console.warn(
      `[env] Warning: Missing environment variables (using defaults): ${missing.join(', ')}`
    );
  }
}

/**
 * Resolved configuration object from environment variables with defaults.
 * @type {Object}
 */
const config = {
  nodeEnv: process.env.TODO_APP_NODE_ENV || 'development',
  port: parseInt(process.env.TODO_APP_PORT, 10) || 3000,
  jwtSecret: process.env.TODO_APP_JWT_SECRET || 'dev-jwt-secret-change-in-production',
  jwtExpiry: process.env.TODO_APP_JWT_EXPIRY || '15m',
  refreshTokenExpiry: process.env.TODO_APP_REFRESH_TOKEN_EXPIRY || '7d',
  logLevel: process.env.TODO_APP_LOG_LEVEL || 'info',
  corsOrigin: process.env.TODO_APP_CORS_ORIGIN || 'http://localhost:8080',
  rateLimitWindowMs: parseInt(process.env.TODO_APP_RATE_LIMIT_WINDOW_MS, 10) || 900000,
  rateLimitMax: parseInt(process.env.TODO_APP_RATE_LIMIT_MAX, 10) || 100,
  dbHost: process.env.TODO_APP_DB_HOST || 'localhost',
  dbPort: parseInt(process.env.TODO_APP_DB_PORT, 10) || 5432,
  dbName: process.env.TODO_APP_DB_NAME || 'todo_app',
  dbUser: process.env.TODO_APP_DB_USER || 'todo_user',
  dbPassword: process.env.TODO_APP_DB_PASSWORD || '',
  redisUrl: process.env.TODO_APP_REDIS_URL || '',
};

module.exports = { validateEnv, config };
