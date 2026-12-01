import test from 'node:test';
import assert from 'node:assert/strict';
import { assertDirectory, buildDirectory, buildHours, capitalize, parseExceptions, parseHours, parseSitemap, parseStore } from './gadis-stores.mjs';

const URL_1 = 'https://www.gadis.es/centros/orzan-acoruna-acoruna-120';
const options = { today: '2026-11-30', syncedAt: '2026-11-30T12:00:00Z', cp: '15003', publishedUntil: '2026-12-25' };
const weekly = (sunday = 'Cerrado') => [['Lunes a Viernes:', '09:00 - 21:30'], ['Sábados:', '09:00 - 14:00 | 17:00 - 21:00'], ['Domingos:', sunday]];
const row = (changes = {}) => ({ id: '120', url: URL_1, name: 'ORZÁN', phone: '+34981 216 263',
  address: { streetAddress: 'Ru. Socorro, Nº 39', addressLocality: 'A CORUÑA', postalCode: '15003', addressRegion: 'A CORUÑA', addressCountry: 'ES' },
  geo: { latitude: 43.37, longitude: -8.4 }, weekly: weekly(), exceptions: [['8 dic - Festivo', 'Cerrado']], services: ['Panadería', 'Parking', 'Wi-Fi'], ...changes });
const list = (kind, rows) => `<div class="x__center-principal-data-timetable-${kind}-list">${rows.map(([a, b]) => `<div><p class="a">${a}</p><p class="b">${b}</p></div>`).join('')}</div>`;
const page = ({ exceptions = row().exceptions, extra = '' } = {}) => {
  const r = row();
  return `<script type="application/ld+json">${JSON.stringify({ '@type': 'GroceryStore', url: URL_1, name: r.name, address: r.address, geo: r.geo, telephone: r.phone })}</script>
<main>${list('normal', r.weekly)}${exceptions.length ? `<p>Fechas y horarios especiales</p>${list('exception', exceptions)}` : ''}
<div class="x__service-card-list"><div class="x__service-card-list-item"><img src="a.svg"/><p class="b">Panadería</p></div></div>
<div class="x__gadisline-list-card"><img src="d.svg"/><p>Reparto a domicilio</p></div>${extra}</main>`;
};

test('sitemap keeps only Spanish store pages', () => {
  const xml = [URL_1, URL_1, 'https://www.gadis.es/gl/centros/orzan-acoruna-acoruna-120', 'https://www.gadis.es/recetas/x-1'].map((u) => `<loc>${u}</loc>`).join('');
  assert.deepEqual(parseSitemap(xml), [URL_1]);
  assert.throws(() => parseSitemap('<loc>https://www.gadis.es/</loc>'));
});

test('store page: weekly, exceptions and per-store services only', () => {
  const parsed = parseStore(page(), URL_1);
  assert.equal(parsed.weekly.length, 3);
  assert.deepEqual(parsed.exceptions, [['8 dic - Festivo', 'Cerrado']]);
  assert.deepEqual(parsed.services, ['Panadería']);
  assert.deepEqual(parseStore(page({ exceptions: [] }), URL_1).exceptions, []);
  assert.throws(() => parseStore(page({ exceptions: [], extra: 'Fechas y horarios especiales' }), URL_1), /ilegibles/);
  const empty = '<p>Fechas y horarios especiales</p><div class="x__center-principal-data-timetable-exception-list"></div><style>.x__service-card-list-item{}</style>';
  assert.deepEqual(parseStore(page({ exceptions: [], extra: empty }), URL_1).exceptions, []);
  assert.throws(() => parseStore(page(), URL_1.replace('120', '121')), /incompatible/);
});

test('hours and dates reject unknown formats', () => {
  assert.equal(parseHours('09:00 - 14:00 | 17:00 - 21:00').opens_2, '17:00');
  assert.equal(parseHours('Cerrado').status, 'closed');
  assert.throws(() => parseHours('Consultar'));
  assert.throws(() => parseHours('09:00 - 25:00'));
  assert.deepEqual([...parseExceptions([['6 ene - Reyes', 'Cerrado']], '2026-11-30').keys()], ['2027-01-06']);
  assert.deepEqual([...parseExceptions([['25 dic - Navidad', 'Cerrado']], '2027-01-04').keys()], ['2026-12-25']);
  assert.throws(() => parseExceptions([['7 dic - Primer domingo mensual', '09:00 - 14:00']], '2026-11-30'));
  assert.throws(() => parseExceptions([['8 dic - Festivo', 'Cerrado'], ['8 dic - Festivo', '09:00 - 14:00']], '2026-11-30'));
});

test('exceptions win; holidays and unannounced Sundays stay unknown', () => {
  const hours = buildHours(row({ exceptions: [['8 dic - Festivo', 'Cerrado'], ['20 dic - Domingos pares', '09:00 - 14:00']] }), options);
  const day = (date) => hours.find((h) => h.date === date);
  assert.equal(day('2026-12-08').special_code, 'SPECIAL');
  assert.equal(day('2026-12-20').closes, '14:00');
  assert.equal(day('2026-12-13').status, 'closed');
  assert.equal(day('2026-12-13').special_code, 'WEEKLY');
  assert.equal(day('2026-12-06'), undefined, 'national holiday without exception');
  assert.equal(day('2026-12-27'), undefined, 'Sunday beyond the published window');
  assert.equal(day('2027-01-06'), undefined);
  assert.equal(day('2026-12-28').opens, '09:00');
  assert.equal(hours[0].date, '2026-11-30');
  const open = buildHours(row({ weekly: weekly('09:00 - 14:00') }), options);
  assert.equal(open.find((h) => h.date === '2026-12-27').closes, '14:00');
});

test('directory normalizes names, phone, services and guards coverage', () => {
  const second = row({ id: '121', url: URL_1.replace('120', '121'), name: 'GADIS-HÍPER BENAVENTE', services: [],
    address: { ...row().address, streetAddress: 'CALLE ANTONIO VÁZQUEZ S/N', addressLocality: 'Santiago' }, geo: { latitude: 42.88, longitude: -8.54 } });
  const dir = buildDirectory([second, row()], options);
  const [a, b] = dir.stores;
  assert.equal(a.city, 'A Coruña'); assert.equal(a.province, 'A Coruña'); assert.equal(a.phone, '981216263');
  assert.equal(a.format, 'supermercado'); assert.equal(a.has_parking, true); assert.equal(a.has_ready_meals, null);
  assert.deepEqual(a.services, ['panaderia', 'wifi_gratis']);
  assert.equal(b.format, 'hipermercado'); assert.equal(b.city, 'Santiago de Compostela'); assert.equal(b.address, 'Calle Antonio Vázquez S/N');
  assert.equal(b.has_parking, null);
  assert.equal(capitalize('SAN ANDRÉS DEL RABANEDO'), 'San Andrés del Rabanedo');
  assert.throws(() => buildDirectory([row({ services: ['Gasolinera'] })], options), /servicio nuevo/);
  assert.throws(() => buildDirectory([row(), row({ id: '121' })], options), /duplicada/);
  assert.doesNotThrow(() => assertDirectory(dir, { minStores: 2 }));
  assert.throws(() => assertDirectory(dir, { minStores: 220 }), /cobertura/);
  assert.throws(() => assertDirectory(dir, { minStores: 1, previousIds: ['1', '2'] }), /cobertura/);
});
