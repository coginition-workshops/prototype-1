const { pool } = require('../config/database');

/**
 * List of migration files in order.
 * Each migration must export UP and DOWN SQL strings.
 */
const MIGRATIONS = [
  { name: '001_create_todos', module: require('./001_create_todos') },
];

/**
 * Ensure the migrations tracking table exists.
 */
const ensureMigrationsTable = async (client) => {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
};

/**
 * Get list of already-applied migration names.
 * @param {import('pg').PoolClient} client
 * @returns {Promise<string[]>} Applied migration names
 */
const getAppliedMigrations = async (client) => {
  const result = await client.query(
    'SELECT name FROM schema_migrations ORDER BY id ASC'
  );
  return result.rows.map((row) => row.name);
};

/**
 * Run all pending migrations (up).
 * Executes each migration in a transaction for safety.
 */
const migrate = async () => {
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    const applied = await getAppliedMigrations(client);

    for (const migration of MIGRATIONS) {
      if (!applied.includes(migration.name)) {
        console.log(`Applying migration: ${migration.name}`);
        await client.query('BEGIN');
        try {
          await client.query(migration.module.UP);
          await client.query(
            'INSERT INTO schema_migrations (name) VALUES ($1)',
            [migration.name]
          );
          await client.query('COMMIT');
          console.log(`Migration applied: ${migration.name}`);
        } catch (error) {
          await client.query('ROLLBACK');
          console.error(`Migration failed: ${migration.name}`, error.message);
          throw error;
        }
      } else {
        console.log(`Migration already applied: ${migration.name}`);
      }
    }
    console.log('All migrations complete.');
  } finally {
    client.release();
  }
};

/**
 * Rollback the last applied migration (down).
 * Removes the migration record and runs the DOWN SQL.
 */
const rollback = async () => {
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    const applied = await getAppliedMigrations(client);

    if (applied.length === 0) {
      console.log('No migrations to rollback.');
      return;
    }

    const lastApplied = applied[applied.length - 1];
    const migration = MIGRATIONS.find((m) => m.name === lastApplied);

    if (!migration) {
      console.error(`Migration file not found for: ${lastApplied}`);
      return;
    }

    console.log(`Rolling back migration: ${migration.name}`);
    await client.query('BEGIN');
    try {
      await client.query(migration.module.DOWN);
      await client.query('DELETE FROM schema_migrations WHERE name = $1', [
        migration.name,
      ]);
      await client.query('COMMIT');
      console.log(`Migration rolled back: ${migration.name}`);
    } catch (error) {
      await client.query('ROLLBACK');
      console.error(`Rollback failed: ${migration.name}`, error.message);
      throw error;
    }
  } finally {
    client.release();
  }
};

/**
 * CLI entry point for running migrations.
 * Usage: node runner.js [migrate|rollback]
 */
const command = process.argv[2] || 'migrate';

if (require.main === module) {
  const run = command === 'rollback' ? rollback : migrate;
  run()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration runner failed:', error);
      process.exit(1);
    });
}

module.exports = { migrate, rollback };
