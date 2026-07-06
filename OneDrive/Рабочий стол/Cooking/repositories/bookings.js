const { pool } = require('../db');
const ApiError = require('../utils/api-error');

async function listBookingsByCustomer(customerId) {
  const result = await pool.query(
    `
      SELECT
        b.id,
        b.slot_id,
        b.status,
        b.created_at,
        s.title,
        s.starts_at,
        bc.reason_text AS cancellation_reason
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      LEFT JOIN booking_cancellations bc ON bc.booking_id = b.id
      WHERE b.customer_id = $1
      ORDER BY b.created_at DESC
    `,
    [customerId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    slotId: row.slot_id,
    slotStartsAt: row.starts_at,
    title: row.title,
    status: row.status,
    createdAt: row.created_at,
    cancellationReason: row.cancellation_reason
  }));
}

async function findBookingById(bookingId) {
  const result = await pool.query(
    `
      SELECT b.*, s.title, s.starts_at, s.capacity, s.remaining_seats, s.status AS slot_status
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      WHERE b.id = $1
    `,
    [bookingId]
  );
  return result.rows[0];
}

function validateRentalItems(rentalItems) {
  if (!Array.isArray(rentalItems)) {
    return { hasErrors: true, errors: { rentalItems: 'Неверный формат списка опций аренды' } };
  }

  const errors = {};
  rentalItems.forEach((item, index) => {
    if (!item || typeof item.rentalOptionId !== 'string' || item.rentalOptionId.trim() === '') {
      errors[`rentalItems[${index}].rentalOptionId`] = 'Не указан rentalOptionId';
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      errors[`rentalItems[${index}].quantity`] = 'Количество должно быть целым числом больше 0';
    }
  });

  return { hasErrors: Object.keys(errors).length > 0, errors };
}

function normalizeAllergies(allergies) {
  if (!Array.isArray(allergies)) {
    return [];
  }

  return allergies
    .filter((value) => typeof value === 'string' && value.trim())
    .map((value) => value.trim());
}

function normalizeCancellationReason(reason) {
  const trimmed = typeof reason === 'string' ? reason.trim() : '';
  return trimmed || 'Отменено клиентом';
}

async function createBooking(customerId, slotId, rentalItems = [], allergies = []) {
  const validated = validateRentalItems(rentalItems);
  if (validated.hasErrors) {
    throw new ApiError(400, 'validation_error', 'Некорректные данные бронирования');
  }

  const cleanedAllergies = normalizeAllergies(allergies);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const slotResult = await client.query(
      `SELECT id, remaining_seats, status, cancellation_reason FROM slots WHERE id = $1 FOR UPDATE`,
      [slotId]
    );

    if (!slotResult.rowCount) {
      throw new ApiError(404, 'not_found', 'Слот не найден.');
    }

    const slot = slotResult.rows[0];
    if (slot.status !== 'available' || slot.remaining_seats <= 0 || slot.cancellation_reason) {
      throw new ApiError(410, 'gone', slot.cancellation_reason || 'Слот больше недоступен.');
    }

    const existingBooking = await client.query(
      `SELECT id FROM bookings WHERE slot_id = $1 AND customer_id = $2 AND status = 'active'`,
      [slotId, customerId]
    );
    if (existingBooking.rowCount) {
      throw new ApiError(409, 'conflict', 'Место занято или бронь уже существует.');
    }

    if (rentalItems.length) {
      const optionIds = rentalItems.map((item) => item.rentalOptionId);
      const optionsResult = await client.query(
        `
          SELECT ro.id, sro.available_quantity
          FROM rental_options ro
          JOIN slot_rental_options sro ON sro.rental_option_id = ro.id
          WHERE sro.slot_id = $1 AND ro.id = ANY($2)
        `,
        [slotId, optionIds]
      );

      const availability = new Map(optionsResult.rows.map((row) => [row.id, row.available_quantity]));
      rentalItems.forEach((item) => {
        const available = availability.get(item.rentalOptionId);
        if (available == null) {
          throw new ApiError(400, 'validation_error', `Недоступная опция аренды ${item.rentalOptionId}`);
        }
        if (item.quantity > available) {
          throw new ApiError(409, 'conflict', `Недостаточно доступной опции ${item.rentalOptionId}`);
        }
      });
    }

    const createdBooking = await client.query(
      `INSERT INTO bookings(slot_id, customer_id, status) VALUES ($1, $2, 'active') RETURNING id, slot_id, status, created_at`,
      [slotId, customerId]
    );

    const bookingId = createdBooking.rows[0].id;

    if (rentalItems.length) {
      const rentalInsertText = `INSERT INTO booking_rental_options(booking_id, rental_option_id, quantity) VALUES ($1, $2, $3)`;
      for (const item of rentalItems) {
        await client.query(rentalInsertText, [bookingId, item.rentalOptionId, item.quantity]);
      }
    }

    if (cleanedAllergies.length) {
      const allergyInsertText = `INSERT INTO booking_allergies(booking_id, allergy_text) VALUES ($1, $2)`;
      for (const allergy of cleanedAllergies) {
        await client.query(allergyInsertText, [bookingId, allergy]);
      }
    }

    await client.query(
      `UPDATE slots SET remaining_seats = remaining_seats - 1, updated_at = now() WHERE id = $1`,
      [slotId]
    );

    await client.query('COMMIT');

    return {
      id: bookingId,
      slotId,
      status: 'active',
      createdAt: createdBooking.rows[0].created_at,
      rentalItems,
      allergies: cleanedAllergies
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function cancelBooking(customerId, bookingId, reason = null) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const bookingResult = await client.query(
      `SELECT id, slot_id, status FROM bookings WHERE id = $1 AND customer_id = $2 FOR UPDATE`,
      [bookingId, customerId]
    );
    if (!bookingResult.rowCount) {
      throw new ApiError(404, 'not_found', 'Бронь не найдена.');
    }

    const booking = bookingResult.rows[0];
    if (booking.status !== 'active') {
      throw new ApiError(409, 'conflict', 'Бронь уже не активна.');
    }

    await client.query(
      `UPDATE bookings SET status = 'cancelled_by_client', cancelled_at = now() WHERE id = $1`,
      [bookingId]
    );

    const finalReason = normalizeCancellationReason(reason);
    await client.query(
      `INSERT INTO booking_cancellations(booking_id, reason_code, reason_text) VALUES ($1, $2, $3)`,
      [bookingId, 'client_cancelled', finalReason]
    );

    await client.query(
      `UPDATE slots SET remaining_seats = remaining_seats + 1, updated_at = now() WHERE id = $1`,
      [booking.slot_id]
    );

    await client.query('COMMIT');
    return { id: bookingId, slotId: booking.slot_id, status: 'cancelled_by_client', cancellationReason: finalReason };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  listBookingsByCustomer,
  createBooking,
  cancelBooking,
  validateRentalItems,
  normalizeAllergies,
  normalizeCancellationReason
};
