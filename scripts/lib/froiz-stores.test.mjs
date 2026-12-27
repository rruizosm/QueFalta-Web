import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertDirectory, buildDirectory, buildStoreHours, locate, noticeOpenings, normalizeStore, parseWeek,
} from './froiz-stores.mjs';

const row = (over = {}) => ({
  codEnt: 1, codSubent: 2, country: 'ES', address: 'Cobián Roffignac, 22', locality: 'Pontevedra ', postalCode: '36002',
  province: 'Pontevedra', phone: '986866806', hasParking: true, hasDelivery: true, isOnlineEnabled: false,
  lat: 42.432369, lng: -8.641725, isOpenOnSunday: false,
  openingHourMorning: '09:00', closingHourMorning: '22:00', openingHourAfternoon: '00:00', closingHourAfternoon: '00:00',
  openingHourSundayMorning: '00:00', closingHourSundayMorning: '00:00', openingHourSundayAfternoon: '00:00', closingHourSundayAfternoon: '00:00',
  ...over,
});
const types = { '1-2': 'hipermercado', '1-3': 'supermercado', '1-24': 'cash_carry', '8-1': 'supermercado' };
const options = { today: '2026-11-30', syncedAt: '2026-11-30T05:00:00Z', days: 42 };
const sunday = { isOpenOnSunday: true, openingHourSundayMorning: '09:30', closingHourSundayMorning: '14:30' };

test('horario continuo, partido y domingo', () => {
  assert.deepEqual(parseWeek(row()), { weekdays: { opens: '09:00', closes: '22:00', opens_2: null, closes_2: null }, sunday: null });
  const split = parseWeek(row({ closingHourMorning: '14:30', openingHourAfternoon: '16:30', closingHourAfternoon: '21:00', ...sunday }));
  assert.equal(split.weekdays.opens_2, '16:30');
  assert.equal(split.sunday.closes, '14:30');
});

test('un horario que no se entiende deja la tienda sin horario', () => {
  for (const over of [
    { openingHourMorning: '00:00', closingHourMorning: '00:00' },
    { closingHourMorning: '08:00' },
    { openingHourAfternoon: '16:30' },
    { openingHourAfternoon: '21:00', closingHourAfternoon: '23:00' },
    { isOpenOnSunday: true },
    { openingHourMorning: null },
  ]) assert.equal(parseWeek(row(over)), null, JSON.stringify(over));
});

test('fechas: desde el lunes, sin festivos y sin domingos de diciembre cerrados', () => {
  const week = parseWeek(row());
  const rows = buildStoreHours({ externalId: '1-2', week, postalCode: '36002', ...options, today: '2026-12-02' });
  const byDate = new Map(rows.map((r) => [r.date, r]));
  assert.equal(rows[0].date, '2026-11-30');
  assert.equal(byDate.get('2026-12-07').status, 'open'); // no es festivo en Galicia
  for (const date of ['2026-12-06', '2026-12-08', '2026-12-13', '2026-12-25', '2027-01-01', '2027-01-06']) assert.equal(byDate.has(date), false, date);
  assert.equal(byDate.get('2027-01-10').status, 'closed');
  assert.equal(byDate.get('2027-01-10').opens, null);
  assert.ok(rows.every((r) => r.special_code === 'WEEKLY'));
  assert.equal(rows.at(-1).date, '2027-01-12');
});

test('festivos de cada comunidad', () => {
  const week = parseWeek(row());
  const has = (postalCode, date) => buildStoreHours({ externalId: '1', week, postalCode, ...options })
    .some((r) => r.date === date);
  // 7 de diciembre: festivo en Madrid y Castilla y León, no en Castilla-La Mancha.
  assert.equal(has('45280', '2026-12-07'), true);
  assert.equal(has('28320', '2026-12-07'), false);
  assert.equal(has('24001', '2026-12-07'), false);
});

test('tienda abierta en domingo: diciembre con su horario', () => {
  const rows = buildStoreHours({ externalId: '1', week: parseWeek(row(sunday)), postalCode: '36002', ...options });
  assert.equal(rows.find((r) => r.date === '2026-12-13').opens, '09:30');
});

test('aperturas de domingo anunciadas por Froiz', () => {
  const openings = noticeOpenings('1-2', 'Cobián Roffignac, 22 ');
  assert.equal(openings.get('2026-12-20').opens, '11:00');
  assert.equal(noticeOpenings('1-2', 'Otra calle, 1'), null); // la ficha cambió de dirección
  assert.equal(noticeOpenings('1-3', 'Cobián Roffignac, 22'), null); // no figura en el aviso
  const rows = buildStoreHours({ externalId: '1-2', week: parseWeek(row()), postalCode: '36002', ...options, today: '2026-12-14', openings });
  const byDate = new Map(rows.map((r) => [r.date, r]));
  for (const date of ['2026-12-20', '2026-12-27']) {
    assert.deepEqual([byDate.get(date).status, byDate.get(date).opens, byDate.get(date).closes, byDate.get(date).special_code], ['open', '11:00', '21:00', 'NOTICE'], date);
  }
  assert.equal(byDate.has('2026-12-13'), false); // el domingo 13 sigue sin dato
  assert.equal(byDate.get('2027-01-03').status, 'closed');
});

test('ficha normalizada', () => {
  const { store } = normalizeStore(row(), types, options);
  assert.equal(store.external_id, '1-2');
  assert.equal(store.format, 'hipermercado');
  assert.equal(store.city, 'Pontevedra');
  assert.equal(store.province, 'PONTEVEDRA');
  assert.equal(store.phone, '986866806');
  assert.equal(store.has_parking, true);
  assert.deepEqual(store.services, ['entrega_a_domicilio']);
  assert.equal(normalizeStore(row({ postalCode: '4930-327' }), types, options).reason, 'datos');
});

test('las correcciones de ubicacion solo valen mientras la ficha no cambie', () => {
  const published = { lat: 40.375256, lng: -3.759154 };
  assert.equal(locate('1-247', 'Salvador Allende, 6', published).latitude, 40.537012);
  assert.equal(locate('1-247', 'Salvador Allende, 8', published).fixed, false);
  assert.equal(locate('1-247', 'Salvador Allende, 6', { lat: 40.54, lng: -3.63 }).latitude, 40.54);
  assert.equal(locate('1-195', 'Avda. Juan Pablo II, 24', { lat: null, lng: null }).fixed, true);
  assert.equal(locate('1-2', 'x', { lat: null, lng: null }), null);
  assert.equal(locate('1-2', 'x', { lat: -8.6, lng: 42.4 }), null);
});

test('directorio: solo España y sin mayoristas', () => {
  const directory = buildDirectory([
    row(),
    row({ codEnt: 8, codSubent: 1, country: 'PT' }),
    row({ codSubent: 24 }),
    row({ codSubent: 3, openingHourMorning: '' }),
    row(),
  ], types, options);
  assert.equal(directory.total, 3);
  assert.equal(directory.abroad, 1);
  assert.equal(directory.excluded, 1);
  assert.deepEqual(directory.stores.map((s) => s.external_id), ['1-2', '1-3']);
  assert.equal(directory.unparsed.length, 1);
  assert.equal(directory.rejected, 1);
  assert.ok(directory.hours.every((r) => r.external_id === '1-2'));
});

test('guardarrailes', () => {
  const stores = Array.from({ length: 237 }, (_, i) => ({ external_id: `1-${i}` }));
  const hours = stores.map((s) => ({ external_id: s.external_id, date: options.today }));
  const ok = { total: 237, stores, hours, unlocated: [], unparsed: [], untyped: [], rejected: 0 };
  const check = (over, extra = {}) => () => assertDirectory({ ...ok, ...over }, { today: options.today, ...extra });
  assert.doesNotThrow(check({}, { previousCount: 237 }));
  assert.throws(check({ stores: stores.slice(0, 200) }), /minimo/);
  assert.throws(check({ unlocated: Array(10) }), /sin coordenadas/);
  assert.throws(check({ unparsed: Array(10) }), /ilegibles/);
  assert.throws(check({ untyped: Array(20) }), /sin formato/);
  assert.throws(check({ rejected: 9 }), /rechazadas/);
  assert.throws(check({ hours: hours.slice(0, 100) }), /con horario/);
  assert.throws(check({}, { previousCount: 250 }), /publicadas/);
});
