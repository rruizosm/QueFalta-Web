import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRanges, parseWeek, buildDirectory, assertDirectory } from './plusfresc-stores.mjs';
const options = { today: '2026-11-30', syncedAt: '2026-11-30T12:00:00Z', days: 42 };
const shop = (id = '01') => ({ shop_id: id, shop_name: 'Plusfrésc: TEST', address: 'CARRER TEST, 1\n\n25001 LLEIDA\nLLEIDA ESPAÑA', latitude: 41.61, longitude: 0.62 });
const detail = (row, opening = '9.00h-21.00h') => ({ name: row.shop_name, address: row.address, phone: '973123456', opening, has_parking: false, has_butcher: true, has_fish: false, has_wifi: true });

test('unlabelled ranges never imply weekdays or Sunday closures', () => {
  const row = shop(), result = buildDirectory([row], { '01': detail(row) }, options);
  assert.deepEqual(parseWeek('9.00h-21.00h').week, {});
  assert.equal(result.hours.length, 0);
  assert.equal(result.stores[0].hours_text.original, '9.00h-21.00h');
  assert.equal(result.stores[0].external_id, '01');
});
test('malformed and overlapping times are never silently corrected', () => {
  for (const raw of ['9.00h-210.00h', '9.00h-21.99h', '9h-14h-13h-21h', '9h-14h-21h', '9h-21h festius']) assert.equal(parseRanges(raw), null, raw);
  assert.deepEqual(parseWeek('dill 9.00h-210.00h').week, {});
});
test('explicit days support split hours, day ranges and mixed lists', () => {
  const { week } = parseWeek('dill i dj 10h a 13h/dm-dx i div 10h a 13.h-16.30h a 19.30h/diss 10h a 13.h-17h a 20h');
  assert.deepEqual(Object.keys(week), ['1', '2', '3', '4', '5', '6']);
  assert.equal(week[1].opens_2, null);
  assert.equal(week[2].opens_2, '16:30');
  assert.equal(week[6].closes_2, '20:00');
  assert.equal(week[7], undefined);
});
test('Sunday can be confirmed while the rest of the week stays unknown', () => {
  const { week } = parseWeek('9.00h-21.00h dium 9.00h-14.30h');
  assert.deepEqual(Object.keys(week), ['7']);
  assert.equal(week[7].closes, '14:30');
});
test('only explicit closures create closed days; holidays stay unknown', () => {
  const row = shop(), result = buildDirectory([row], { '01': detail(row, 'dill tancat / dim-dij 10.00h a 13.00h / div 10.00h a 13.00h - 17.00h a 20.00h / diss 10.00h a 13.00h') }, options);
  assert.equal(result.hours.find((h) => h.date === '2026-11-30').status, 'closed');
  for (const date of ['2026-12-06', '2026-12-08', '2026-12-25', '2026-12-26', '2027-01-01', '2027-01-06']) assert(!result.hours.some((h) => h.date === date), date);
  assert(result.hours.every((h) => h.special_code === 'WEEKLY'));
});
test('duplicated source coordinates remain flagged for address-only maps', () => {
  const a = shop(), b = { ...shop('A8'), address: 'OTHER ROAD, 2\n25001 LLEIDA\nLLEIDA ESPAÑA' };
  const result = buildDirectory([a, b], { '01': detail(a), A8: detail(b) }, options);
  assert(result.stores.every((s) => s.hours_text.coordinates_unverified));
  assert(result.stores.every((s) => s.published));
});
test('Zaragoza uses Aragón holidays and unsupported calendar years stay unknown', () => {
  const row = { ...shop('83'), address: 'MAELLA, 29\n50794 NONASPE\nZARAGOZA ESPAÑA' };
  const details = { '83': detail(row, 'dill-div 9h-14h diss 9h-13h') };
  const result = buildDirectory([row], details, options);
  assert(result.hours.some((h) => h.date === '2026-11-30'));
  assert(!result.hours.some((h) => h.date === '2026-12-07'));
  assert(!result.hours.some((h) => h.date === '2026-12-08'));
  assert.equal(buildDirectory([row], details, { ...options, today: '2028-01-10' }).hours.length, 0);
});
test('Sunka keeps its banner, unknown attributes stay null, services are explicit', () => {
  const row = { ...shop('67'), shop_name: 'SUNKA ' };
  const [store] = buildDirectory([row], { '67': detail(row) }, options).stores;
  assert.equal(store.format, 'sunka');
  assert.equal(store.has_ready_meals, null);
  assert.equal(store.opened_on, null);
  assert.equal(store.has_parking, false);
  assert.deepEqual(store.services, ['carniceria', 'wifi_gratis']);
});
test('missing details, repeated IDs, and missing previous stores abort publication', () => {
  const row = shop();
  assert.throws(() => buildDirectory([row], {}, options));
  assert.throws(() => buildDirectory([row, row], { '01': detail(row) }, options));
  const data = buildDirectory([row], { '01': detail(row) }, options);
  assertDirectory(data, { minStores: 1 });
  assert.throws(() => assertDirectory(data, { minStores: 1, previousIds: ['02'] }));
});
