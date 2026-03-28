/**
 * Todo CRUD routes with user_id scoping.
 * Uses in-memory storage designed for PostgreSQL migration.
 * All data access patterns use parameterized-style queries for future DB compatibility.
 * @module routes/todos
 */

const express = require('express');
const { authenticate } = require('../middleware/auth');
const { validateTodoCreate } = require('../middleware/validate');
const { NotFoundError } = require('../utils/errors');

const router = express.Router();

/** @type {Array<Object>} In-memory todo storage */
const todos = [];
let nextId = 1;

/**
 * Simulates: SELECT * FROM todos WHERE user_id = $1 ORDER BY created_at DESC
 * @param {string} userId
 * @returns {Array<Object>}
 */
function findTodosByUserId(userId) {
  return todos.filter((todo) => todo.user_id === userId);
}

/**
 * Simulates: SELECT * FROM todos WHERE id = $1 AND user_id = $2
 * @param {number} id
 * @param {string} userId
 * @returns {Object|undefined}
 */
function findTodoByIdAndUserId(id, userId) {
  return todos.find((todo) => todo.id === id && todo.user_id === userId);
}

/**
 * Simulates: INSERT INTO todos (id, text, completed, user_id) VALUES ($1, $2, $3, $4) RETURNING *
 * @param {string} text
 * @param {string} userId
 * @returns {Object}
 */
function createTodo(text, userId) {
  const todo = {
    id: nextId++,
    text,
    completed: false,
    user_id: userId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  todos.push(todo);
  return todo;
}

/**
 * Simulates: UPDATE todos SET completed = NOT completed, updated_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING *
 * @param {number} id
 * @param {string} userId
 * @returns {Object|null}
 */
function toggleTodoComplete(id, userId) {
  const todo = findTodoByIdAndUserId(id, userId);
  if (!todo) return null;
  todo.completed = !todo.completed;
  todo.updated_at = new Date().toISOString();
  return todo;
}

/**
 * Simulates: DELETE FROM todos WHERE id = $1 AND user_id = $2 RETURNING *
 * @param {number} id
 * @param {string} userId
 * @returns {boolean}
 */
function deleteTodoByIdAndUserId(id, userId) {
  const index = todos.findIndex((todo) => todo.id === id && todo.user_id === userId);
  if (index === -1) return false;
  todos.splice(index, 1);
  return true;
}

// All todo routes require authentication
router.use(authenticate);

/**
 * GET /api/todos
 * Returns all todos for the authenticated user.
 */
router.get('/', (req, res) => {
  const userTodos = findTodosByUserId(req.user.id);
  res.json(userTodos);
});

/**
 * POST /api/todos
 * Creates a new todo for the authenticated user.
 */
router.post('/', validateTodoCreate, (req, res) => {
  const todo = createTodo(req.body.text, req.user.id);
  res.status(201).json(todo);
});

/**
 * PUT /api/todos/:id
 * Toggles the completed status of a todo owned by the authenticated user.
 */
router.put('/:id', (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  const todo = toggleTodoComplete(id, req.user.id);

  if (!todo) {
    return next(new NotFoundError('Todo not found'));
  }

  res.json(todo);
});

/**
 * DELETE /api/todos/:id
 * Deletes a todo owned by the authenticated user.
 */
router.delete('/:id', (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  const deleted = deleteTodoByIdAndUserId(id, req.user.id);

  if (!deleted) {
    return next(new NotFoundError('Todo not found'));
  }

  res.status(204).send();
});

/**
 * Reset in-memory store to default state (for testing).
 */
function resetStore(userId) {
  todos.length = 0;
  todos.push(
    { id: 1, text: 'Sample todo item', completed: false, user_id: userId || 'test-user-id', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 2, text: 'Another task', completed: true, user_id: userId || 'test-user-id', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
  );
  nextId = 3;
}

module.exports = router;
module.exports.resetStore = resetStore;
