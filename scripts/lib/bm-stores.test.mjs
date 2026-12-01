import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDirectory, assertDirectory, range, listing, markers, detail, addDays } from './bm-stores.mjs';
import { esEspecial } from '../../src/lib/tiendasFormato.js';
const options = { today: '2026-11-30', syncedAt: '2026-11-30T09:00:00Z' };
const sample = { id: '123', name: 'BM URBAN PRUEBA', city: 'BILBAO', address: 'C/ Prueba, 1. 48001 BILBAO.',
  summary: '09:00 - 21:00', latitude: 43.26, longitude: -2.94, sections: ['Panadería'], services: [],
  days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((d) => [d, '09:00 - 21:00']) };
test('calendar is confined to the captured seven days, including exceptional weekday closures', () => {
  const row = structuredClone(sample); row.days[3][1] = 'Cerrado'; row.days[4][1] = '';
  const dir = buildDirectory([row], options);
  assert.equal(dir.hours.length, 6);
  assert.equal(dir.hours.find((h) => h.date === '2026-12-03').status, 'closed');
  assert(!dir.hours.some((h) => h.date === '2026-12-04'));
  assert(dir.hours.every((h) => h.date >= options.today && h.date < addDays(options.today, 7)));
  assertDirectory(dir, { minStores: 1 });
  assert.throws(() => assertDirectory(dir, { minStores: 2 }));
  assert.throws(() => assertDirectory(dir, { minStores: 1, previousCount: 2 }));
  assert.throws(() => buildDirectory([row], { ...options, today: '2026-12-01' }), /calendario/);
  assert(!esEspecial(['2026-12-03', 'c', null, null, 'PUBLISHED']));
});
test('blank table uses only explicit Monday–Saturday summary; Sunday stays unknown', () => {
  const row = { ...sample, summary: 'LUN-SAB: 09:00 - 14:30/17:00 - 21:00', days: sample.days.map(([d]) => [d, '']) };
  const dir = buildDirectory([row], options);
  assert.equal(dir.hours.length, 6);
  assert(dir.hours.every((h) => h.opens_2 === '17:00'));
  assert(!dir.hours.some((h) => h.date === '2026-12-06'));
  assert.equal(buildDirectory([{ ...row, summary: '09:00 - 21:00' }], options).hours.length, 0);
});
test('missing services are unknown, positive published services are preserved, phones are discarded', () => {
  const dir = buildDirectory([{ ...sample, phone: '999123456', sections: ['Platos preparados'], services: ['Parking', 'Servicio a domicilio'] }], options);
  assert.equal(dir.stores[0].phone, null);
  assert.equal(dir.stores[0].has_ready_meals, true);
  assert.equal(dir.stores[0].has_parking, true);
  assert(dir.stores[0].services.includes('entrega_a_domicilio'));
  assert(!JSON.stringify(dir).includes('999123456'));
  assert.equal(buildDirectory([sample], options).stores[0].has_parking, null);
  assert.throws(() => buildDirectory([{ ...sample, services: ['Servicio desconocido'] }], options));
});
test('known postal typo has a narrowly scoped correction and retains provenance', () => {
  const row = { ...sample, id: '14138', city: 'AZKOITIA', address: 'Txerloia Auzoa, 8 29720 AZKOITIA.', latitude: 43.17197, longitude: -2.30188 };
  const dir = buildDirectory([row], options);
  assert.equal(dir.stores[0].postal_code, '20720');
  assert.equal(dir.stores[0].hours_text.original_postal_code, '29720');
  assert.throws(() => buildDirectory([{ ...row, id: '999' }], options));
});
test('invalid identity, location, calendar and ranges fail before publication', () => {
  assert.throws(() => buildDirectory([sample, sample], options));
  assert.throws(() => buildDirectory([{ ...sample, latitude: null }], options));
  assert.throws(() => buildDirectory([{ ...sample, days: sample.days.slice(1) }], options));
  assert.throws(() => range('09:00 - 14:00 / 13:00 - 21:00'));
  assert.throws(() => range('09:00 - 25:00'));
  assert.throws(() => range('Consultar'));
  assert.equal(range(''), null);
});
test('embedded marker JSON is parsed without executing source JavaScript', () => {
  const html = 'var marcadores = [["BILBAO: BM",43.2,-2.9],]; <a href="tienda-123.htm">';
  assert.deepEqual(listing(html), ['123']);
  assert.equal(markers(html)[0][1], 43.2);
  assert.throws(() => markers('var marcadores = [process.exit()];'));
  assert.throws(() => listing('var marcadores = [];'));
  assert.throws(() => detail('<html>Error</html>', '123'));
});
