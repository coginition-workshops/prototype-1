/**
 * Authentication routes: register, login, refresh token, logout.
 * Uses in-memory user store designed for PostgreSQL migration.
 * @module routes/auth
 */

const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { config } = require('../config/env');
const userModel = require('../models/user');
const { validateRegister, validateLogin } = require('../middleware/validate');
const { ConflictError, UnauthorizedError } = require('../utils/errors');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * Generates a JWT access token.
 * @param {Object} user - User object with id and email
 * @returns {string} Signed JWT
 */
function generateAccessToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiry }
  );
}

/**
 * Generates a cryptographically random refresh token and stores it.
 * @param {string} userId - User ID to associate with token
 * @returns {Promise<string>} Refresh token string
 */
async function generateRefreshToken(userId) {
  const token = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date();
  // Parse refresh token expiry (e.g., '7d' -> 7 days)
  const match = config.refreshTokenExpiry.match(/^(\d+)([dhms])$/);
  if (match) {
    const value = parseInt(match[1], 10);
    const unit = match[2];
    const multipliers = { d: 86400000, h: 3600000, m: 60000, s: 1000 };
    expiresAt.setTime(expiresAt.getTime() + value * (multipliers[unit] || 86400000));
  } else {
    // Default: 7 days
    expiresAt.setTime(expiresAt.getTime() + 7 * 86400000);
  }

  await userModel.storeRefreshToken(token, userId, expiresAt);
  return token;
}

/**
 * POST /api/auth/register
 * Creates a new user account.
 */
router.post('/register', validateRegister, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const existing = await userModel.findByEmail(email);
    if (existing) {
      return next(new ConflictError('An account with this email already exists'));
    }

    const user = await userModel.createUser(email, password);
    const accessToken = generateAccessToken(user);
    const refreshToken = await generateRefreshToken(user.id);

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/login
 * Authenticates a user and returns tokens.
 */
router.post('/login', validateLogin, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await userModel.findByEmail(email);
    if (!user) {
      return next(new UnauthorizedError('Invalid email or password'));
    }

    const isValid = await userModel.verifyPassword(password, user.password_hash);
    if (!isValid) {
      return next(new UnauthorizedError('Invalid email or password'));
    }

    const accessToken = generateAccessToken({ id: user.id, email: user.email });
    const refreshToken = await generateRefreshToken(user.id);

    res.json({
      user: {
        id: user.id,
        email: user.email,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/refresh
 * Exchanges a valid refresh token for a new access token and refresh token.
 * Implements token rotation (old refresh token is invalidated).
 */
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(new UnauthorizedError('Refresh token is required'));
    }

    const tokenRecord = await userModel.findRefreshToken(refreshToken);
    if (!tokenRecord) {
      return next(new UnauthorizedError('Invalid or expired refresh token'));
    }

    // Rotate: delete old token
    await userModel.deleteRefreshToken(refreshToken);

    const user = await userModel.findById(tokenRecord.user_id);
    if (!user) {
      return next(new UnauthorizedError('User not found'));
    }

    const newAccessToken = generateAccessToken({ id: user.id, email: user.email });
    const newRefreshToken = await generateRefreshToken(user.id);

    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/logout
 * Invalidates the provided refresh token.
 * Requires authentication.
 */
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await userModel.deleteRefreshToken(refreshToken);
    }

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
