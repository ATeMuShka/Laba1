const test = require('node:test');
const assert = require('node:assert/strict');

const {
  isSlotAvailable,
  getSlotAvailabilityState,
  normalizeAllergies,
  validateRentalSelections,
  buildBookingPayload,
  getBookingStatusLabel
} = require('../client/booking-logic.js');
const { normalizeCancellationReason } = require('../repositories/bookings.js');

test('slot is available when status is available and seats remain', () => {
  const slot = {
    id: 'slot-1',
    status: 'available',
    remainingSeats: 2,
    cancellationReason: null
  };

  assert.equal(isSlotAvailable(slot), true);
});

test('slot is unavailable when no seats left or slot cancelled', () => {
  assert.equal(isSlotAvailable({ status: 'available', remainingSeats: 0, cancellationReason: null }), false);
  assert.equal(isSlotAvailable({ status: 'cancelled', remainingSeats: 3, cancellationReason: 'Сломано' }), false);
});

test('availability state explains why a slot cannot be booked', () => {
  assert.deepEqual(getSlotAvailabilityState({ status: 'available', remainingSeats: 2, cancellationReason: null }), {
    isAvailable: true,
    reason: null
  });
  assert.deepEqual(getSlotAvailabilityState({ status: 'available', remainingSeats: 0, cancellationReason: null }), {
    isAvailable: false,
    reason: 'Нет свободных мест'
  });
  assert.deepEqual(getSlotAvailabilityState({ status: 'cancelled', remainingSeats: 2, cancellationReason: 'Сломано' }), {
    isAvailable: false,
    reason: 'Сломано'
  });
});

test('allergies are trimmed and empty lines removed', () => {
  assert.deepEqual(normalizeAllergies('  орехи  \n\n  молоко  '), ['орехи', 'молоко']);
  assert.deepEqual(normalizeAllergies('   '), []);
});

test('rental selections validate against availability', () => {
  const rentalOptions = [
    { id: 'opt-1', availableQuantity: 2 },
    { id: 'opt-2', availableQuantity: 1 }
  ];

  const selections = [
    { rentalOptionId: 'opt-1', quantity: 2 },
    { rentalOptionId: 'opt-2', quantity: 0 },
    { rentalOptionId: 'opt-3', quantity: 1 }
  ];

  const result = validateRentalSelections(selections, rentalOptions);

  assert.equal(result.hasErrors, true);
  assert.equal(result.errors['opt-2'], 'Количество должно быть от 1 до 1');
  assert.equal(result.errors['opt-3'], 'Недоступная опция');
});

test('buildBookingPayload skips empty selections and cleans allergies', () => {
  const payload = buildBookingPayload('slot-7', [
    { rentalOptionId: 'opt-1', quantity: 2 },
    { rentalOptionId: 'opt-2', quantity: 0 }
  ], '  орехи  \n\n');

  assert.deepEqual(payload, {
    slotId: 'slot-7',
    rentalItems: [{ rentalOptionId: 'opt-1', quantity: 2 }],
    allergies: ['орехи']
  });
});

test('booking status labels are readable', () => {
  assert.equal(getBookingStatusLabel('active'), 'Активна');
  assert.equal(getBookingStatusLabel('cancelled_by_client'), 'Отменена вами');
});

test('cancellation reasons are normalized before storage', () => {
  assert.equal(normalizeCancellationReason('  срочно  '), 'срочно');
  assert.equal(normalizeCancellationReason('   '), 'Отменено клиентом');
});
