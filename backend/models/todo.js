const { query } = require('../config/database');

/**
 * Find all todos, optionally filtered by user_id.
 * @param {number} [userId] - Optional user ID filter
 * @returns {Promise<Array>} List of todo objects
 */
const findAll = async (userId) => {
  if (userId) {
    const result = await query(
      'SELECT id, user_id, text, completed, created_at, updated_at FROM todos WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return result.rows;
  }
  const result = await query(
    'SELECT id, user_id, text, completed, created_at, updated_at FROM todos ORDER BY created_at DESC'
  );
  return result.rows;
};

/**
 * Find a single todo by ID.
 * @param {number} id - Todo ID
 * @returns {Promise<Object|null>} Todo object or null
 */
const findById = async (id) => {
  const result = await query(
    'SELECT id, user_id, text, completed, created_at, updated_at FROM todos WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
};

/**
 * Create a new todo.
 * @param {Object} todo - Todo data
 * @param {number} todo.userId - User ID
 * @param {string} todo.text - Todo text
 * @returns {Promise<Object>} Created todo object
 */
const create = async ({ userId, text }) => {
  const result = await query(
    'INSERT INTO todos (user_id, text, completed) VALUES ($1, $2, FALSE) RETURNING id, user_id, text, completed, created_at, updated_at',
    [userId, text]
  );
  return result.rows[0];
};

/**
 * Toggle the completed status of a todo.
 * @param {number} id - Todo ID
 * @returns {Promise<Object|null>} Updated todo object or null
 */
const toggleCompleted = async (id) => {
  const result = await query(
    'UPDATE todos SET completed = NOT completed, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, user_id, text, completed, created_at, updated_at',
    [id]
  );
  return result.rows[0] || null;
};

/**
 * Delete a todo by ID.
 * @param {number} id - Todo ID
 * @returns {Promise<boolean>} True if a row was deleted
 */
const remove = async (id) => {
  const result = await query('DELETE FROM todos WHERE id = $1', [id]);
  return result.rowCount > 0;
};

module.exports = {
  findAll,
  findById,
  create,
  toggleCompleted,
  remove,
};
