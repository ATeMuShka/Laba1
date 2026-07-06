require('dotenv').config();
const { pool } = require('../db');
const path = require('path');
const fs = require('fs');

const sqlFile = path.resolve(__dirname, '..', 'db', 'postgresql', '001_init.sql');

if (!fs.existsSync(sqlFile)) {
  console.error(`Migration file not found: ${sqlFile}`);
  process.exit(1);
}

const script = fs.readFileSync(sqlFile, 'utf-8');

async function runMigration() {
  try {
    await pool.query(script);
    console.log('Migration completed successfully.');
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error.message);
    await pool.end();
    process.exit(1);
  }
}

runMigration();
