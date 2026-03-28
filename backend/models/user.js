/**
 * In-memory user store with interface designed for PostgreSQL migration.
 * All methods use parameterized-style patterns for future DB compatibility.
 * @module models/user
 */

const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const SALT_ROUNDS = 10;

/** @type {Map<string, Object>} Users keyed by id */
const usersById = new Map();

/** @type {Map<string, string>} Email to userId index */
const emailIndex = new Map();

/** @type {Map<string, Object>} Refresh tokens keyed by token string */
const refreshTokens = new Map();

/**
 * Creates a new user with hashed password.
 * Designed to map to: INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3) RETURNING *
 * @param {string} email - User email
 * @param {string} password - Plain-text password to hash
 * @returns {Promise<Object>} Created user (without password_hash)
 */
async function createUser(email, password) {
  const id = crypto.randomUUID();
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const now = new Date().toISOString();

  const user = {
    id,
    email: email.toLowerCase(),
    password_hash: passwordHash,
    created_at: now,
    updated_at: now,
  };

  usersById.set(id, user);
  emailIndex.set(user.email, id);

  const { password_hash, ...safeUser } = user;
  return safeUser;
}

/**
 * Finds a user by email.
 * Designed to map to: SELECT * FROM users WHERE email = $1
 * @param {string} email - Email to search
 * @returns {Promise<Object|null>} User object or null
 */
async function findByEmail(email) {
  const userId = emailIndex.get(email.toLowerCase());
  if (!userId) return null;
  return usersById.get(userId) || null;
}

/**
 * Finds a user by id.
 * Designed to map to: SELECT * FROM users WHERE id = $1
 * @param {string} id - User ID
 * @returns {Promise<Object|null>} User object or null
 */
async function findById(id) {
  return usersById.get(id) || null;
}

/**
 * Verifies a plain-text password against a hash.
 * @param {string} password - Plain-text password
 * @param {string} hash - Bcrypt hash
 * @returns {Promise<boolean>} True if password matches
 */
async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * Stores a refresh token.
 * Designed to map to: INSERT INTO refresh_tokens (token, user_id, expires_at) VALUES ($1, $2, $3)
 * @param {string} token - Refresh token string
 * @param {string} userId - Associated user ID
 * @param {Date} expiresAt - Expiration timestamp
 */
async function storeRefreshToken(token, userId, expiresAt) {
  refreshTokens.set(token, {
    token,
    user_id: userId,
    expires_at: expiresAt,
    created_at: new Date().toISOString(),
  });
}

/**
 * Finds and validates a refresh token.
 * Designed to map to: SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()
 * @param {string} token - Refresh token to look up
 * @returns {Promise<Object|null>} Token record or null if expired/missing
 */
async function findRefreshToken(token) {
  const record = refreshTokens.get(token);
  if (!record) return null;
  if (new Date(record.expires_at) < new Date()) {
    refreshTokens.delete(token);
    return null;
  }
  return record;
}

/**
 * Deletes a refresh token (for logout / rotation).
 * Designed to map to: DELETE FROM refresh_tokens WHERE token = $1
 * @param {string} token - Token to delete
 */
async function deleteRefreshToken(token) {
  refreshTokens.delete(token);
}

/**
 * Deletes all refresh tokens for a user (e.g., on password change).
 * Designed to map to: DELETE FROM refresh_tokens WHERE user_id = $1
 * @param {string} userId - User ID
 */
async function deleteAllRefreshTokensForUser(userId) {
  for (const [key, value] of refreshTokens.entries()) {
    if (value.user_id === userId) {
      refreshTokens.delete(key);
    }
  }
}

module.exports = {
  createUser,
  findByEmail,
  findById,
  verifyPassword,
  storeRefreshToken,
  findRefreshToken,
  deleteRefreshToken,
  deleteAllRefreshTokensForUser,
};
