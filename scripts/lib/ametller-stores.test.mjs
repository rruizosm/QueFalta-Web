import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDirectory, buildHours, assertDirectory, parseDay, isSpanishShop } from './ametller-stores.mjs';
const options = { today: '2026-11-28', syncedAt: '2026-11-28T12:00:00Z', days: 42 };
const fixture = (overrides = {}) => ({ id: 123, country: 'ES', name: 'Ametller Origen', status: 'ACTIVE',
  streetAndNumber: 'Carrer Major 1', zip: '08001', city: 'Barcelona', lat: 41.4, lng: 2.1,
  phone: '+34 999 999 999', email: 'not-retained@example.com', dateCreated: '2025-01-01',
  openingHours: Array.from({ length: 6 }, (_, i) => ({ dayOfWeek: i + 1, from1: '09:00', to1: i === 5 ? '20:00' : '21:00' })),
  specialOpeningHours: [{ date: '2026-12-08', from1: '09:00', to1: '15:00' }, { date: '2026-12-25', closed: true }],
  ...overrides });
test('excludes parking and Andorra without excluding regular shops', () => {
  assert.equal(isSpanishShop(fixture()), true);
  assert.equal(isSpanishShop(fixture({ name: 'Pàrquing Ametller Origen' })), false);
  assert.equal(isSpanishShop(fixture({ country: 'AD', zip: 'AD600' })), false);
});
test('never retains phone, email or raw data; unknown parking is not false', () => {
  const data = buildDirectory([fixture()], options);
  assert.equal(data.stores[0].phone, null);
  assert.equal(data.stores[0].has_parking, null);
  assert.equal(data.stores[0].opened_on, null);
  assert.doesNotMatch(JSON.stringify(data), /999|not-retained|dateCreated|"raw"/);
});
test('preserves Saturday, omitted Sunday closure and dated exceptions', () => {
  const hours = buildHours(fixture(), options);
  assert.equal(hours.find((h) => h.date === '2026-11-28').closes, '20:00');
  assert.equal(hours.find((h) => h.date === '2026-11-29').status, 'closed');
  assert.equal(hours.find((h) => h.date === '2026-12-08').closes, '15:00');
  assert.equal(hours.find((h) => h.date === '2026-12-25').status, 'closed');
  assert.equal(hours[0].date, '2026-11-23');
});
test('unknown weekdays stay absent; announced dates without hours stay unknown', () => {
  const hours = buildHours(fixture({ openingHours: [{ dayOfWeek: 6, from1: '09:00', to1: '20:00' }],
    specialOpeningHours: [{ date: '2026-12-08' }] }), options);
  assert.equal(hours.some((h) => h.date === '2026-11-30'), false);
  assert.equal(hours.find((h) => h.date === '2026-12-08').opens, null);
});
test('retains split ranges, midnight, and rejects incomplete or overlapping hours', () => {
  assert.equal(parseDay({ from1: '09:00', to1: '13:00', from2: '16:00', to2: '21:00' }).opens_2, '16:00');
  assert.equal(parseDay({ from1: '00:00', to1: '24:00' }).closes, '24:00');
  assert.throws(() => parseDay({ from1: '09:00' }));
  assert.throws(() => parseDay({ from1: '09:00', to1: '14:00', from2: '13:00', to2: '21:00' }));
});
test('services and boolean attributes are mapped independently', () => {
  const data = buildDirectory([fixture({ services: [{ title: 'Formatgeria' }, { title: 'Parking' }],
    attributes: [{ externalId: 'sells_food_prepared', value: 'true' }, { externalId: 'has_in_store_pickup', value: 'true' }] })], options);
  assert.equal(data.stores[0].has_parking, true);
  assert.equal(data.stores[0].has_ready_meals, true);
  assert.deepEqual(data.stores[0].services, ['click_collect', 'queseria']);
});
test('temporary closures override ordinary and special openings until reopening', () => {
  const hours = buildHours(fixture({ temporarilyClosed: { temporarilyClosed: true, reopenDate: '2026-12-09' } }), options);
  assert.equal(hours.find((h) => h.date === '2026-12-08').status, 'closed');
  assert.equal(hours.find((h) => h.date === '2026-12-09').status, 'open');
});
test('technical endDate is not a closure; future opening is unpublished', () => {
  const data = buildDirectory([fixture({ endDate: '2026-11-30' })], options);
  assert.equal(data.hours.find((h) => h.date === '2026-12-01').status, 'open');
  assert.equal(buildDirectory([fixture({ openingDate: '2026-12-01' })], options).stores[0].published, false);
});
test('rejects duplicates, invalid geolocation, malformed dates and incomplete feeds', () => {
  assert.throws(() => buildDirectory([fixture(), fixture()], options), /repetido/);
  assert.throws(() => buildDirectory([fixture({ lat: 0 })], options), /coordenadas/);
  assert.throws(() => buildDirectory([fixture({ specialOpeningHours: [{ date: '2026-02-30', closed: true }] })], options));
  assert.throws(() => assertDirectory(buildDirectory([fixture()], options)));
  assert.throws(() => assertDirectory(buildDirectory([fixture()], options), { minStores: 1, previousCount: 100 }));
});
