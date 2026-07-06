require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const ApiError = require('./utils/api-error');
const { authenticateToken } = require('./middleware/auth');
const { findUserByUsername, findUserById, verifyPassword } = require('./repositories/users');
const { listSlots, getSlotById } = require('./repositories/slots');
const { listBookingsByCustomer, createBooking, cancelBooking } = require('./repositories/bookings');

const app = express();
const port = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';
const JWT_EXPIRATION = process.env.JWT_EXPIRATION || '1h';

app.use((req, res, next) => {
  const start = Date.now();
  const originalSend = res.send;

  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const safeHeaders = { ...req.headers };
    if (safeHeaders.authorization) {
      safeHeaders.authorization = 'REDACTED';
    }

    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      type: 'http',
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs,
      query: req.query,
      body: req.body,
      headers: safeHeaders
    }));
  });

  next();
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client')));

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      throw new ApiError(400, 'validation_error', 'Требуются username и password');
    }

    const user = await findUserByUsername(username);
    const valid = await verifyPassword(user, password);
    if (!valid) {
      throw new ApiError(401, 'unauthorized', 'Неверные учетные данные');
    }

    const token = jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, {
      expiresIn: JWT_EXPIRATION
    });

    res.json({ accessToken: token, tokenType: 'Bearer', expiresIn: JWT_EXPIRATION });
  } catch (error) {
    next(error);
  }
});

app.get('/api/profile', authenticateToken, async (req, res, next) => {
  try {
    const user = await findUserById(req.user.id);
    if (!user) {
      throw new ApiError(404, 'not_found', 'Пользователь не найден');
    }

    res.json({ profile: user });
  } catch (error) {
    next(error);
  }
});

app.get('/api/slots', async (req, res, next) => {
  try {
    const slots = await listSlots({ dateFrom: req.query.dateFrom, dateTo: req.query.dateTo });
    res.json({ slots });
  } catch (error) {
    next(error);
  }
});

app.get('/api/slots/:slotId', async (req, res, next) => {
  try {
    const slot = await getSlotById(req.params.slotId);
    if (!slot) {
      throw new ApiError(404, 'not_found', 'Слот не найден.');
    }
    res.json({ slot });
  } catch (error) {
    next(error);
  }
});

app.get('/api/bookings', authenticateToken, async (req, res, next) => {
  try {
    const bookings = await listBookingsByCustomer(req.user.id);
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
});

app.post('/api/bookings', authenticateToken, async (req, res, next) => {
  try {
    const { slotId, rentalItems = [], allergies = [] } = req.body || {};
    const booking = await createBooking(req.user.id, slotId, rentalItems, allergies);
    res.location(`/api/bookings/${booking.id}`);
    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
});

app.delete('/api/bookings/:bookingId', authenticateToken, async (req, res, next) => {
  try {
    const { reason } = req.body || {};
    await cancelBooking(req.user.id, req.params.bookingId, reason);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client', 'index.html'));
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({ code: err.code, message: err.message });
  }

  console.error(err);
  res.status(500).json({ code: 'internal_error', message: 'Внутренняя ошибка сервера' });
});

app.listen(port, () => {
  console.log(`Cooking Studio backend listening on http://localhost:${port}`);
});
