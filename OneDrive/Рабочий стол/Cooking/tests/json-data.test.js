const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const jsonDir = path.join(root, 'json');

function readJson(fileName) {
  const fullPath = path.join(jsonDir, fileName);
  const raw = fs.readFileSync(fullPath, 'utf8');
  return JSON.parse(raw);
}

function assertNonEmptyString(value, message) {
  assert.equal(typeof value, 'string', message);
  assert.ok(value.trim().length > 0, message);
}

function assertNonEmptyArray(value, message) {
  assert.ok(Array.isArray(value), message);
  assert.ok(value.length > 0, message);
}

test('booking form JSON has the expected booking flow contract', () => {
  const data = readJson('booking-form.json');

  assertNonEmptyString(data.id, 'booking form id must be present');
  assertNonEmptyString(data.name, 'booking form name must be present');
  assertNonEmptyString(data.title, 'booking form title must be present');
  assertNonEmptyString(data.description, 'booking form description must be present');
  assertNonEmptyString(data.summary, 'booking form summary must be present');

  assert.ok(data.export && typeof data.export === 'object', 'booking form export block must exist');
  assertNonEmptyString(data.export.apiRequest, 'booking form export apiRequest must be present');
  assert.ok(data.export.payload && typeof data.export.payload === 'object', 'booking form export payload must exist');
  assert.ok(data.export.payload.slotId, 'booking form payload must contain slotId');
  assert.ok(Array.isArray(data.export.payload.rentalItems), 'booking form payload must contain rentalItems array');
  assert.ok(Array.isArray(data.export.payload.allergies), 'booking form payload must contain allergies array');

  assertNonEmptyArray(data.actions, 'booking form actions must not be empty');
  assertNonEmptyArray(data.expectations, 'booking form expectations must not be empty');
  assertNonEmptyArray(data.results, 'booking form results must not be empty');
  assertNonEmptyArray(data.errors, 'booking form errors must not be empty');
  assertNonEmptyArray(data.states, 'booking form states must not be empty');
  assertNonEmptyArray(data.notes, 'booking form notes must not be empty');
});

test('my bookings JSON exposes the booking list contract', () => {
  const data = readJson('my-bookings.json');

  assertNonEmptyString(data.id, 'my bookings id must be present');
  assertNonEmptyString(data.name, 'my bookings name must be present');
  assertNonEmptyString(data.title, 'my bookings title must be present');
  assertNonEmptyString(data.summary, 'my bookings summary must be present');

  assert.ok(data.export && typeof data.export === 'object', 'my bookings export block must exist');
  assertNonEmptyString(data.export.api, 'my bookings export api must be present');
  assert.ok(data.export.responseShape && typeof data.export.responseShape === 'object', 'my bookings responseShape must exist');
  assert.ok(data.export.responseShape.status, 'my bookings responseShape must include status');
  assert.ok(data.export.responseShape.cancellationReason, 'my bookings responseShape must include cancellationReason');

  assertNonEmptyArray(data.actions, 'my bookings actions must not be empty');
  assertNonEmptyArray(data.expectations, 'my bookings expectations must not be empty');
  assertNonEmptyArray(data.results, 'my bookings results must not be empty');
  assertNonEmptyArray(data.states, 'my bookings states must not be empty');
  assertNonEmptyArray(data.notes, 'my bookings notes must not be empty');
});

test('slots list JSON contains the slot catalog contract', () => {
  const data = readJson('slots-list.json');

  assertNonEmptyString(data.id, 'slots list id must be present');
  assertNonEmptyString(data.name, 'slots list name must be present');
  assertNonEmptyString(data.title, 'slots list title must be present');
  assertNonEmptyString(data.summary, 'slots list summary must be present');

  assert.ok(data.export && typeof data.export === 'object', 'slots list export block must exist');
  assertNonEmptyString(data.export.api, 'slots list export api must be present');
  assert.ok(data.export.responseShape && typeof data.export.responseShape === 'object', 'slots list responseShape must exist');
  assert.ok(data.export.responseShape.remainingSeats, 'slots list responseShape must include remainingSeats');
  assert.ok(data.export.responseShape.status, 'slots list responseShape must include status');

  assertNonEmptyArray(data.actions, 'slots list actions must not be empty');
  assertNonEmptyArray(data.expectations, 'slots list expectations must not be empty');
  assertNonEmptyArray(data.results, 'slots list results must not be empty');
  assertNonEmptyArray(data.states, 'slots list states must not be empty');
  assertNonEmptyArray(data.notes, 'slots list notes must not be empty');
});
