const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('child_process');
const path = require('path');
const { Pool } = require('pg');

const root = path.resolve(__dirname, '..');
const migrateScript = path.join(root, 'scripts', 'migrate.js');

function runMigration() {
  const env = Object.assign({}, process.env, {
    DATABASE_URL: process.env.DATABASE_URL || 'postgresql://cooking:cooking@localhost:5432/cooking_app',
    PSQL_PATH: process.env.PSQL_PATH || 'psql'
  });
  execFileSync(process.execPath, [migrateScript], { env, stdio: 'pipe' });
}

async function isDatabaseAvailable() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://cooking:cooking@localhost:5432/cooking_app'
  });

  try {
    await pool.query('SELECT 1');
    return true;
  } catch (error) {
    return false;
  } finally {
    await pool.end();
  }
}

test('migration script completes successfully', async (t) => {
  if (!(await isDatabaseAvailable())) {
    t.skip();
    return;
  }

  runMigration();
  assert.ok(true);
});
