const jwt = require('jsonwebtoken');
const ApiError = require('../utils/api-error');

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new ApiError(401, 'unauthorized', 'Необходима авторизация'));
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.sub, username: payload.username };
    next();
  } catch (error) {
    next(new ApiError(401, 'invalid_token', 'Неверный токен авторизации'));
  }
}

module.exports = { authenticateToken };
