/**
 * JWT authentication middleware.
 * Verifies Bearer token from Authorization header and attaches user to request.
 * @module middleware/auth
 */

const jwt = require('jsonwebtoken');
const { config } = require('../config/env');
const { UnauthorizedError } = require('../utils/errors');

/**
 * Middleware that verifies JWT access token.
 * Attaches decoded user payload to req.user on success.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing or invalid Authorization header'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
    };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('Token has expired'));
    }
    return next(new UnauthorizedError('Invalid token'));
  }
}

module.exports = { authenticate };
