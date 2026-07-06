const { pool } = require('../db');
const ApiError = require('../utils/api-error');

async function listSlots({ dateFrom, dateTo }) {
  const conditions = [];
  const values = [];

  if (dateFrom) {
    values.push(dateFrom);
    conditions.push(`s.starts_at >= $${values.length}`);
  }
  if (dateTo) {
    values.push(dateTo);
    conditions.push(`s.starts_at <= $${values.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT
      s.id,
      s.starts_at,
      s.title,
      c.full_name AS chef_name,
      s.remaining_seats,
      s.status,
      s.cancellation_reason,
      s.capacity
    FROM slots s
    JOIN chefs c ON c.id = s.chef_id
    ${whereClause}
    ORDER BY s.starts_at ASC
  `;

  const result = await pool.query(sql, values);
  return result.rows.map((row) => ({
    id: row.id,
    startsAt: row.starts_at,
    title: row.title,
    chefName: row.chef_name,
    remainingSeats: row.remaining_seats,
    status: row.status,
    cancellationReason: row.cancellation_reason,
    capacity: row.capacity
  }));
}

async function getSlotById(slotId) {
  const slotResult = await pool.query(
    `
      SELECT
        s.id,
        s.starts_at,
        s.ends_at,
        s.title,
        s.description,
        s.capacity,
        s.remaining_seats,
        s.status,
        s.cancellation_reason,
        c.id AS chef_id,
        c.full_name AS chef_full_name,
        c.photo_url AS chef_photo_url,
        p.id AS program_id,
        p.title AS program_title,
        p.description AS program_description
      FROM slots s
      JOIN chefs c ON c.id = s.chef_id
      JOIN programs p ON p.id = s.program_id
      WHERE s.id = $1
    `,
    [slotId]
  );

  if (!slotResult.rowCount) {
    return null;
  }

  const slotRow = slotResult.rows[0];
  const optionsResult = await pool.query(
    `
      SELECT
        ro.id,
        ro.name,
        ro.unit,
        ro.price,
        sro.available_quantity
      FROM slot_rental_options sro
      JOIN rental_options ro ON ro.id = sro.rental_option_id
      WHERE sro.slot_id = $1
      ORDER BY ro.name ASC
    `,
    [slotId]
  );

  return {
    id: slotRow.id,
    startsAt: slotRow.starts_at,
    endsAt: slotRow.ends_at,
    title: slotRow.title,
    description: slotRow.description,
    chef: {
      id: slotRow.chef_id,
      fullName: slotRow.chef_full_name,
      photoUrl: slotRow.chef_photo_url
    },
    capacity: slotRow.capacity,
    remainingSeats: slotRow.remaining_seats,
    status: slotRow.status,
    cancellationReason: slotRow.cancellation_reason,
    program: {
      id: slotRow.program_id,
      title: slotRow.program_title,
      description: slotRow.program_description
    },
    rentalOptions: optionsResult.rows.map((row) => ({
      id: row.id,
      name: row.name,
      unit: row.unit,
      price: parseFloat(row.price),
      availableQuantity: row.available_quantity
    })),
    restrictions: []
  };
}

module.exports = {
  listSlots,
  getSlotById
};
