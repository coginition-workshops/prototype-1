const express = require('express');
const router = express.Router();
const todoModel = require('../models/todo');
const logger = require('../utils/logger');

/**
 * GET /api/todos
 * Retrieve all todos. Optionally filter by user_id query param.
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.query.user_id ? parseInt(req.query.user_id, 10) : undefined;
    const todos = await todoModel.findAll(userId);
    res.json(todos);
  } catch (error) {
    logger.error('Failed to fetch todos', {
      correlationId: req.correlationId,
      error: error.message,
    });
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve todos',
        details: [],
      },
    });
  }
});

/**
 * POST /api/todos
 * Create a new todo. Requires { text } in body. Uses user_id=1 as default.
 */
router.post('/', async (req, res) => {
  try {
    const { text, user_id: userId } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Text is required and must be a non-empty string',
          details: [{ field: 'text', issue: 'required' }],
        },
      });
    }

    if (text.length > 500) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Text must be 500 characters or fewer',
          details: [{ field: 'text', issue: 'max_length' }],
        },
      });
    }

    const todo = await todoModel.create({
      userId: userId || 1,
      text: text.trim(),
    });
    res.status(201).json(todo);
  } catch (error) {
    logger.error('Failed to create todo', {
      correlationId: req.correlationId,
      error: error.message,
    });
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to create todo',
        details: [],
      },
    });
  }
});

/**
 * PUT /api/todos/:id
 * Toggle the completed status of a todo.
 */
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id)) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid todo ID',
          details: [{ field: 'id', issue: 'invalid_format' }],
        },
      });
    }

    const todo = await todoModel.toggleCompleted(id);

    if (!todo) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Todo not found',
          details: [],
        },
      });
    }

    res.json(todo);
  } catch (error) {
    logger.error('Failed to update todo', {
      correlationId: req.correlationId,
      error: error.message,
    });
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update todo',
        details: [],
      },
    });
  }
});

/**
 * DELETE /api/todos/:id
 * Delete a todo by ID.
 */
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id)) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid todo ID',
          details: [{ field: 'id', issue: 'invalid_format' }],
        },
      });
    }

    const deleted = await todoModel.remove(id);

    if (!deleted) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Todo not found',
          details: [],
        },
      });
    }

    res.status(204).send();
  } catch (error) {
    logger.error('Failed to delete todo', {
      correlationId: req.correlationId,
      error: error.message,
    });
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to delete todo',
        details: [],
      },
    });
  }
});

module.exports = router;
