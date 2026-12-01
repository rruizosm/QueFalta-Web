import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDirectory, buildHours, assertDirectory } from './aldi-stores.mjs';
const options = { today: '2026-11-30', syncedAt: '2026-11-30T10:00:00Z', days: 42 };
const fixture = (extra = {}) => ({ id: 1, identifier: 'ES000001', name: 'ALDI', country: 'ES',
  city: 'Madrid', zip: '28015', streetAndNumber: 'Calle Ejemplo 1', lat: 40.4, lng: -3.7,
  openingHours: Array.from({ length: 7 }, (_, i) => ({ dayOfWeek: i + 1, ...(i === 6 ? { closed: true } : { from1: '09:00', to1: '21:30' }) })),
  specialOpeningHours: [], services: ['Aparcamiento', 'Horno', 'Accesible sin barreras'], ...extra });
test('official services and provenance, with no invented meals, dates or contacts', () => {
  const dir = buildDirectory([fixture({ phone: '+34900000000', futureOpeningDate: '2027-01-01' })], options);
  assertDirectory(dir, { minStores: 1 });
  const shop = dir.stores[0];
  assert.equal(shop.has_parking, true);
  assert.deepEqual(shop.services, ['panaderia', 'wheelchair']);
  for (const key of ['phone', 'opened_on', 'has_ready_meals', 'status']) assert.equal(shop[key], null);
  assert.equal(shop.source_url, 'https://www.aldi.es/api/store/uberall/1/es');
  assert.equal(JSON.stringify(dir).includes('+34900000000'), false);
  assert.equal(buildDirectory([fixture({ services: [] })], options).stores[0].has_parking, null);
});
test('dated exceptions override Sunday closure and holiday uncertainty', () => {
  const hours = buildHours(fixture({ specialOpeningHours: [
    { date: '2026-12-06', from1: '10:00', to1: '14:00' },
    { date: '2026-12-08', closed: true, from1: '09:00', to1: '21:30' },
  ] }), options);
  assert.equal(hours.find((h) => h.date === '2026-12-06').opens, '10:00');
  assert.equal(hours.find((h) => h.date === '2026-12-08').status, 'closed');
  assert.equal(hours.find((h) => h.date === '2026-12-08').opens, null);
  assert.equal(hours.find((h) => h.date === '2026-12-07'), undefined);
  assert.equal(hours.find((h) => h.date === '2026-12-25'), undefined);
  assert.equal(hours.find((h) => h.date === '2026-12-13').special_code, 'WEEKLY');
});
test('missing calendar and omitted Sunday remain unknown, never closed', () => {
  const dir = buildDirectory([fixture({ openingHours: [] })], options);
  assert.deepEqual(dir.missingHours, ['1']);
  assert.equal(dir.hours.length, 0);
  assert.throws(() => assertDirectory(dir, { minStores: 1 }), /calendarios/);
  const hours = buildHours(fixture({ openingHours: fixture().openingHours.slice(0, 6) }), options);
  assert.equal(hours.find((h) => h.date === '2026-12-13'), undefined);
});
test('retains distant explicit exceptions without projecting the weekly timetable', () => {
  const hours = buildHours(fixture({ specialOpeningHours: [{ date: '2027-05-01', closed: true }] }), options);
  assert.equal(hours.find((h) => h.date === '2027-05-01').status, 'closed');
  assert.equal(hours.find((h) => h.date === '2027-04-30'), undefined);
});
test('split and overnight hours and midnight are preserved', () => {
  const row = fixture({ openingHours: [{ dayOfWeek: 1, from1: '09:00', to1: '14:00', from2: '17:00', to2: '24:00' }] });
  assert.equal(buildHours(row, options)[0].closes_2, '24:00');
  row.openingHours = [{ dayOfWeek: 1, from1: '22:00', to1: '02:00' }];
  assert.equal(buildHours(row, options)[0].closes, '02:00');
});
test('Canary addresses and coordinates validated independently of the mainland', () => {
  const shop = buildDirectory([fixture({ zip: '35214', city: 'Telde', lat: 27.99, lng: -15.39 })], options).stores[0];
  assert.equal(shop.province, 'Las Palmas');
  assert.throws(() => buildDirectory([fixture({ zip: '35214' })], options), /coordenadas/);
});
test('fail before writing on duplicate IDs, addresses, broken schedules or unknown services', () => {
  assert.throws(() => buildDirectory([fixture(), fixture()], options), /repetido/);
  assert.throws(() => buildDirectory([fixture(), fixture({ id: 2 })], options), /dirección repetida/);
  assert.throws(() => buildDirectory([fixture({ services: ['Servicio nuevo'] })], options), /desconocido/);
  assert.throws(() => buildHours(fixture({ specialOpeningHours: [{ date: '2026-02-30', closed: true }] }), options), /fecha/);
  assert.throws(() => buildHours(fixture({ openingHours: [{ dayOfWeek: 1 }] }), options), /sin estado/);
  assert.throws(() => buildHours(fixture({ openingHours: [{ dayOfWeek: 1, from1: '25:00', to1: '26:00' }] }), options), /hora/);
  assert.throws(() => buildHours(fixture({ specialOpeningHours: [{ date: '2026-12-01', closed: true }, { date: '2026-12-01', closed: true }] }), options), /repetida/);
});
test('rejects partial feeds even when the configurable absolute minimum passes', () => {
  const dir = buildDirectory([fixture()], options);
  assert.throws(() => assertDirectory(dir), /incompleto/);
  assert.throws(() => assertDirectory(dir, { minStores: 1, previousCount: 2 }), /incompleto/);
});
