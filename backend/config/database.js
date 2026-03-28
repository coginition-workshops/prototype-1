const { Pool } = require('pg');

/**
 * PostgreSQL connection pool configuration.
 * Uses TODO_APP_ prefixed environment variables per CONVENTIONS.md.
 * @type {Pool}
 */
const pool = new Pool({
  host: process.env.TODO_APP_DB_HOST || 'localhost',
  port: parseInt(process.env.TODO_APP_DB_PORT, 10) || 5432,
  database: process.env.TODO_APP_DB_NAME || 'todo_app',
  user: process.env.TODO_APP_DB_USER || 'todo_user',
  password: process.env.TODO_APP_DB_PASSWORD || 'todo_password',
  max: parseInt(process.env.TODO_APP_DB_POOL_MAX, 10) || 20,
  idleTimeoutMillis: parseInt(process.env.TODO_APP_DB_POOL_IDLE_TIMEOUT, 10) || 30000,
  connectionTimeoutMillis: parseInt(process.env.TODO_APP_DB_POOL_CONN_TIMEOUT, 10) || 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
});

/**
 * Execute a parameterized query against the database.
 * @param {string} text - SQL query with $1, $2, etc. placeholders
 * @param {Array} params - Query parameters
 * @returns {Promise<import('pg').QueryResult>} Query result
 */
const query = async (text, params) => {
  return pool.query(text, params);
};

/**
 * Get a client from the pool for transaction support.
 * @returns {Promise<import('pg').PoolClient>} A database client
 */
const getClient = async () => {
  return pool.connect();
};

/**
 * Check if the database connection is healthy.
 * @returns {Promise<boolean>} True if connection is healthy
 */
const isHealthy = async () => {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (error) {
    return false;
  }
};

module.exports = {
  pool,
  query,
  getClient,
  isHealthy,
};
