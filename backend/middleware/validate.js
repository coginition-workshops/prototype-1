/**
 * Input validation middleware using express-validator.
 * @module middleware/validate
 */

const { body, validationResult } = require('express-validator');
const xss = require('xss');
const { ValidationError } = require('../utils/errors');

/**
 * Processes express-validator results and throws ValidationError if invalid.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new ValidationError('Input validation failed', details));
  }
  next();
}

/**
 * Validation rules for creating a todo.
 * - text: required, max 500 chars, HTML sanitized
 */
const validateTodoCreate = [
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Todo text is required')
    .isLength({ max: 500 })
    .withMessage('Todo text must not exceed 500 characters')
    .customSanitizer((value) => xss(value)),
  handleValidationErrors,
];

/**
 * Validation rules for user registration.
 * - email: valid format, normalized
 * - password: min 8 chars, must contain uppercase, lowercase, and digit
 */
const validateRegister = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/\d/)
    .withMessage('Password must contain at least one digit'),
  handleValidationErrors,
];

/**
 * Validation rules for user login.
 * - email: valid format
 * - password: required
 */
const validateLogin = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors,
];

module.exports = {
  validateTodoCreate,
  validateRegister,
  validateLogin,
  handleValidationErrors,
};
