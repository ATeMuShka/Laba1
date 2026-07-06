require('dotenv').config();
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL || `postgresql://${process.env.POSTGRES_USER || 'cooking'}:${process.env.POSTGRES_PASSWORD || 'cooking'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || 5432}/${process.env.POSTGRES_DB || 'cooking_app'}`;

const pool = new Pool({ connectionString });

module.exports = { pool };
