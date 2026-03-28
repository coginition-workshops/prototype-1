/**
 * Standard application error classes following CONVENTIONS.md error format.
 * @module utils/errors
 */

/**
 * Base application error with standard error code and HTTP status.
 * @extends Error
 */
class AppError extends Error {
  /**
   * @param {string} code - Standard error code (e.g., VALIDATION_ERROR)
   * @param {string} message - Human-readable error message
   * @param {number} statusCode - HTTP status code
   * @param {Array} [details=[]] - Additional error details
   */
  constructor(code, message, statusCode, details = []) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * 400 - Input validation failed.
 * @extends AppError
 */
class ValidationError extends AppError {
  constructor(message = 'Input validation failed', details = []) {
    super('VALIDATION_ERROR', message, 400, details);
    this.name = 'ValidationError';
  }
}

/**
 * 401 - Missing or invalid authentication.
 * @extends AppError
 */
class UnauthorizedError extends AppError {
  constructor(message = 'Missing or invalid authentication') {
    super('UNAUTHORIZED', message, 401);
    this.name = 'UnauthorizedError';
  }
}

/**
 * 403 - Insufficient permissions.
 * @extends AppError
 */
class ForbiddenError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super('FORBIDDEN', message, 403);
    this.name = 'ForbiddenError';
  }
}

/**
 * 404 - Resource not found.
 * @extends AppError
 */
class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super('NOT_FOUND', message, 404);
    this.name = 'NotFoundError';
  }
}

/**
 * 409 - Resource conflict (e.g., duplicate email).
 * @extends AppError
 */
class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super('CONFLICT', message, 409);
    this.name = 'ConflictError';
  }
}

/**
 * 429 - Too many requests.
 * @extends AppError
 */
class RateLimitedError extends AppError {
  constructor(message = 'Too many requests') {
    super('RATE_LIMITED', message, 429);
    this.name = 'RateLimitedError';
  }
}

/**
 * 500 - Unexpected server error.
 * @extends AppError
 */
class InternalError extends AppError {
  constructor(message = 'Unexpected server error') {
    super('INTERNAL_ERROR', message, 500);
    this.name = 'InternalError';
  }
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitedError,
  InternalError,
};
