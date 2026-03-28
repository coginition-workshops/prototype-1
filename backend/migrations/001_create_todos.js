/**
 * Migration 001: Create todos table.
 * Defines the schema for storing todo items with user association.
 */

const UP = `
CREATE TABLE IF NOT EXISTS todos (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  text VARCHAR(500) NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_todos_user_id ON todos(user_id);
`;

const DOWN = `
DROP INDEX IF EXISTS idx_todos_user_id;
DROP TABLE IF EXISTS todos;
`;

module.exports = { UP, DOWN };
