/**
 * Test authentication helpers.
 * Generates valid JWT tokens and CSRF tokens for unit tests.
 */

let jwt;
try {
  jwt = require('jsonwebtoken');
} catch {
  // When running from root (integration tests), resolve from backend/node_modules
  jwt = require(require('path').resolve(__dirname, '../../../backend/node_modules/jsonwebtoken'));
}
const crypto = require('crypto');

const TEST_USER_ID = 'test-user-id';
const TEST_USER_EMAIL = 'test@example.com';
const JWT_SECRET = 'dev-jwt-secret-change-in-production';

/**
 * Generates a valid JWT access token for testing.
 * @param {Object} [overrides] - Override default user payload
 * @returns {string} Bearer token string (without 'Bearer ' prefix)
 */
function generateTestToken(overrides = {}) {
  const payload = {
    sub: overrides.userId || TEST_USER_ID,
    email: overrides.email || TEST_USER_EMAIL,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });
}

/**
 * Generates a CSRF token for testing state-changing requests.
 * @returns {string} CSRF token
 */
function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Adds auth headers to a supertest request.
 * @param {Object} req - supertest request object
 * @param {Object} [options] - Options for token generation
 * @returns {Object} The request with auth headers set
 */
function withAuth(req, options = {}) {
  const token = generateTestToken(options);
  return req.set('Authorization', `Bearer ${token}`);
}

/**
 * Adds auth + CSRF headers to a supertest request for state-changing operations.
 * @param {Object} req - supertest request object
 * @param {Object} [options] - Options for token generation
 * @returns {Object} The request with auth and CSRF headers set
 */
function withAuthAndCsrf(req, options = {}) {
  const token = generateTestToken(options);
  const csrfToken = generateCsrfToken();
  return req
    .set('Authorization', `Bearer ${token}`)
    .set('Cookie', `csrf-token=${csrfToken}`)
    .set('X-CSRF-Token', csrfToken);
}

module.exports = {
  TEST_USER_ID,
  TEST_USER_EMAIL,
  JWT_SECRET,
  generateTestToken,
  generateCsrfToken,
  withAuth,
  withAuthAndCsrf,
};
