const bcrypt = require('bcryptjs');
const { pool } = require('../db');

async function findUserByUsername(username) {
  const result = await pool.query(
    'SELECT id, username, password_hash, full_name FROM customers WHERE username = $1',
    [username]
  );
  return result.rows[0];
}

async function findUserById(id) {
  const result = await pool.query(
    'SELECT id, username, full_name FROM customers WHERE id = $1',
    [id]
  );
  return result.rows[0];
}

async function verifyPassword(user, password) {
  if (!user || !user.password_hash) {
    return false;
  }

  return bcrypt.compare(password, user.password_hash);
}

module.exports = {
  findUserByUsername,
  findUserById,
  verifyPassword
};
