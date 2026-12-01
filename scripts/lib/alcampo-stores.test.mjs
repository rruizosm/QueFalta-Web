import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDirectory, buildHours, parseRanges, sanitizeFeature, assertDirectory, fetchDirectory, isPossibleHoliday } from './alcampo-stores.mjs';
const options = { today: '2026-11-30', syncedAt: '2026-11-30T12:00:00Z', days: 42 };
const range = [{ start: '09:00', end: '21:00' }];
function feature(id = 'sup_1', change = {}) {
  return { type: 'Feature', geometry: { type: 'Point', coordinates: [-3.7, 40.4] }, properties: {
    store_id: id, name: 'Alcampo', address: { lines: ['Calle Uno, 1'], city: 'Madrid', zipcode: '28001', country_code: 'ES' },
    contact: { phone: '911111111', email: 'private@example.com' }, types: ['categories/gcid:supermarket'],
    user_properties: { status: 'OPEN' }, last_updated: '2026-11-30T01:00:00Z', opening_hours: { usual: { default: range } }, ...change,
  } };
}
test('contact information is discarded before snapshots and never imported', () => {
  const row = feature();
  assert.doesNotMatch(JSON.stringify(sanitizeFeature(row)), /phone|email|911111111/);
  const dir = buildDirectory([row], options);
  assert.equal(dir.stores[0].phone, null);
  assert.doesNotMatch(JSON.stringify(dir.stores[0].hours_text), /phone|email|911111111/);
  assertDirectory(dir, { minStores: 1 });
});
test('explicit special closure/opening overrides usual; holidays without exception stay unknown', () => {
  const rows = buildHours({ usual: { default: range }, special: { '2026-12-01': [], '2026-12-08': [{ start: '10:00', end: '14:00' }] } }, { ...options, id: 'sup_1' });
  assert.equal(rows.find((h) => h.date === '2026-12-01').status, 'closed');
  assert.equal(rows.find((h) => h.date === '2026-12-08').opens, '10:00');
  assert.equal(rows.find((h) => h.date === '2026-12-25'), undefined);
  assert.equal(rows.find((h) => h.date === '2026-12-07'), undefined);
});
test('missing weekday in configured week closes; empty source is unknown', () => {
  const rows = buildHours({ usual: { '1': range } }, { ...options, id: 'sup_1' });
  assert.equal(rows.find((h) => h.date === '2026-12-01').status, 'closed');
  assert.equal(rows.find((h) => h.date === '2026-12-01').special_code, 'WEEKLY');
  assert.equal(buildHours({}, { ...options, id: 'sup_1' }).length, 0);
});
test('regional holidays never suppress another community’s ordinary days', () => {
  assert.equal(isPossibleHoliday('2026-12-03', '28001'), false);
  assert.equal(isPossibleHoliday('2026-12-03', '31001'), false);
  assert.equal(isPossibleHoliday('2026-03-19', '31001'), true);
  assert.equal(isPossibleHoliday('2026-03-19', '28001'), false);
  assert.equal(isPossibleHoliday('2026-12-07', '08001'), false);
  assert.equal(isPossibleHoliday('2026-12-07', '28001'), true);
  assert.equal(isPossibleHoliday('2027-06-24', '08001'), true);
  assert.equal(isPossibleHoliday('2027-10-07', '48001'), true);
  assert.equal(isPossibleHoliday('2027-02-02', '38001'), true);
  assert.equal(isPossibleHoliday('2028-01-04', '28001'), true);
});
test('inclusive temporary closure overrides special hours', () => {
  const rows = buildHours({ usual: { default: range }, special: { '2026-12-01': range }, temporary_closure: [{ start: '2026-11-30', end: '2026-12-01' }] }, { ...options, id: 'sup_1' });
  assert.equal(rows.find((h) => h.date === '2026-12-01').special_code, 'TEMPORARY_CLOSING');
  assert.equal(rows.find((h) => h.date === '2026-12-02').status, 'open');
});
test('two ranges, overnight and all-day work; malformed and overlapping ranges fail', () => {
  assert.equal(parseRanges([{ start: '22:00', end: '02:00' }]).closes, '02:00');
  assert.equal(parseRanges([{ 'all-day': true }]).closes, '24:00');
  assert.equal(parseRanges([...range.map((r) => ({ ...r, end: '14:00' })), { start: '16:00', end: '21:00' }]).opens_2, '16:00');
  assert.throws(() => parseRanges([{ start: '25:00', end: '26:00' }]));
  assert.throws(() => parseRanges([...range, ...range]));
  assert.throws(() => buildHours({ special: { '2026-02-30': range } }, { ...options, id: 'sup_1' }));
});
test('ambiguous address or coordinates excludes both identities regardless of list order', () => {
  const a = feature(), b = feature('sup_2');
  b.geometry.coordinates = [-3.71, 40.41]; b.properties.address.lines = ['C. Uno, 1'];
  for (const raw of [[a, b], [b, a]]) {
    const dir = buildDirectory(raw, options);
    assert.equal(dir.stores.length, 0); assert.equal(dir.excluded.length, 2); assert.equal(dir.hours.length, 0);
  }
  b.properties.address.lines = ['Otra calle, 3']; b.geometry.coordinates = a.geometry.coordinates;
  assert.equal(buildDirectory([a, b], options).stores.length, 0);
});
test('gas stations, unconfirmed banners and contradictory cities are excluded', () => {
  const dir = buildDirectory([feature('gas_1'), feature('sup_2', { name: 'Simply Basic' }), feature('sup_3', { address: { country_code: 'ES', city: 'Barcelona', zipcode: '08202', lines: ['Calle Sau, 71'] } })], options);
  assert.equal(dir.stores.length, 0); assert.equal(dir.excluded.length, 3);
});
test('Canary timezone corrected; format comes from Mi Alcampo name, never ID prefix', () => {
  const f = feature('hip_1', { name: 'Mi Alcampo', address: { country_code: 'ES', city: 'Los Cristianos', zipcode: '38650', lines: ['Calle Uno, 1'] } });
  f.geometry.coordinates = [-16.7, 28.05];
  const store = buildDirectory([f], options).stores[0];
  assert.equal(store.city, 'Arona'); assert.equal(store.hours_text.timezone, 'Atlantic/Canary'); assert.equal(store.format, 'mi_alcampo');
  assert.equal(buildDirectory([feature('hip_2')], options).stores[0].format, null);
});
test('stale source, unknown rules and excessive loss abort', () => {
  assert.throws(() => buildDirectory([feature('sup_1', { last_updated: '2026-11-20T00:00Z' })], options));
  assert.throws(() => buildHours({ new_rule: [] }, { ...options, id: 'sup_1' }));
  assert.throws(() => assertDirectory(buildDirectory([feature()], options), { minStores: 1, previousIds: ['sup_old'] }));
});
test('duplicate pagination never produces a partial successful download', async () => {
  let calls = 0;
  const request = async () => ++calls === 1 ? { ok: true, text: async () => "publicKey = 'woos-abc'; https://api.woosmap.com/stores/search/" }
    : { ok: true, json: async () => ({ pagination: { page: 1, pageCount: 1, hasNext: false }, features: [feature(), feature()] }) };
  await assert.rejects(fetchDirectory(request), /ID repetido/);
});
