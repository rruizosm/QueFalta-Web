import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDirectory, buildHours, parseWeekly, parseExceptions, parseDirectory, identity, GEOCODER, assertDirectory, validatePlace } from './ahorramas-stores.mjs';

const options = { today: '2026-11-30', syncedAt: '2026-11-30T12:00:00Z', cp: '28001' };
const row = (changes = {}) => ({ codtda: '001088', direccion: 'Madrid - Calle Uno, 1', municipio: 'Madrid', comunidad: 'Comunidad de Madrid',
  latitude: '40.4', longitude: '-3.7', horario: 'De Lunes a Sábado 9:00 a 21:30',
  excepcionFestivo1: null, excepcionFestivo2: null, excepcionFestivo3: null, festivos: null,
  servicios: '<span title="Amazon Locker"><img title="Amazon Locker"></span>', secciones: '<span title="A comer"></span>',
  store_url: 'https://www.ahorramas.com/encuentra-tu-tienda/comunidad-de-madrid/madrid/calle-uno.html', ...changes });
const place = (r) => ({ identity: identity(r), source: `${GEOCODER}?lon=${r.longitude}&lat=${r.latitude}`, checked: options.today,
  result: { postalCode: '28001', provinceCode: '28', muni: 'Madrid', lat: 40.4, lng: -3.7 } });

test('all published schedule forms, split ranges and explicit Sundays', () => {
  for (const text of ['De Lunes a Sábado 9:00 a 21:30', 'De Lunes a Sábado 9:00 a 21:00']) {
    const week = parseWeekly(text); assert.equal(week[6].opens, '09:00'); assert.equal(week[7], undefined);
  }
  assert.equal(parseWeekly('De Lunes a Sábado 9:00 a 21:30 - Domingos y Festivos de 9:00 a 15:00')[7].closes, '15:00');
  const split = parseWeekly('De Lunes a Viernes 9:00 a 14:00 y 17:00 a 21:00 y Sábados de 9:00 a 14:00');
  assert.equal(split[1].opens_2, '17:00'); assert.equal(split[6].opens_2, null);
  const conditional = parseWeekly('De Lunes a Viernes de 9:00 a 14:00 y de 17:30 a 20:30 Sábados de 9:00 a 14:00 (Festivos con apertura en horario de 9:00 a 14:00 horas)');
  assert.equal(conditional[1].closes_2, '20:30'); assert.equal(conditional[7], undefined);
  assert.throws(() => parseWeekly('De Lunes a Sábado 25:00 a 26:00'));
  assert.throws(() => parseWeekly('Todos los días, consultar tienda'));
});

test('unannounced Sundays and known holidays stay unknown; explicit exceptions win', () => {
  const r = row({ excepcionFestivo1: '7 de Diciembre - Abierto (FIESTA AUTONÓMICA) - De 9:00 a 15:00',
    excepcionFestivo2: '25 de Diciembre - Cerrado (FIESTA NACIONAL)' });
  r.festivos = `${r.excepcionFestivo1}, ${r.excepcionFestivo2}`;
  const hours = buildHours(r, options);
  assert.equal(hours.find((h) => h.date === '2026-12-06'), undefined);
  assert.equal(hours.find((h) => h.date === '2026-12-08'), undefined);
  assert.equal(hours.find((h) => h.date === '2026-12-07').closes, '15:00');
  assert.equal(hours.find((h) => h.date === '2026-12-25').status, 'closed');
  assert.equal(hours.find((h) => h.date === '2026-12-01').special_code, 'WEEKLY');
  const usualSunday = buildHours(row({ horario: 'De Lunes a Sábado 9:00 a 21:30 - Domingos y Festivos de 9:00 a 15:00' }), options);
  assert.equal(usualSunday.find((h) => h.date === '2026-12-13').closes, '15:00');
  assert.equal(usualSunday.find((h) => h.date === '2026-12-06'), undefined);
});

test('regional holiday protection uses the store region', () => {
  assert.equal(buildHours(row(), { ...options, cp: '45001' }).find((h) => h.date === '2026-12-07').special_code, 'WEEKLY');
  assert.equal(buildHours(row(), options).find((h) => h.date === '2026-12-07'), undefined);
});

test('open without announced hours remains open with unknown hours; no fabricated times', () => {
  const r = row({ excepcionFestivo1: '8 de Diciembre - Abierto', festivos: '8 de Diciembre - Abierto' });
  const h = buildHours(r, options).find((h) => h.date === '2026-12-08');
  assert.equal(h.status, 'open'); assert.equal(h.opens, null); assert.equal(h.closes, null);
});

test('year rollover never resurrects stale December exceptions in January', () => {
  const r = row({ excepcionFestivo1: '25 de Diciembre - Cerrado (FIESTA NACIONAL)', festivos: '25 de Diciembre - Cerrado (FIESTA NACIONAL)' });
  assert.equal(parseExceptions(r, '2027-01-01').size, 0);
  const jan = row({ excepcionFestivo1: '1 de Enero - Cerrado', festivos: '1 de Enero - Cerrado' });
  assert(parseExceptions(jan, '2026-12-20').has('2027-01-01'));
  const badSunday = row({ excepcionFestivo1: '7 de Diciembre - Abierto (DOMINGO)', festivos: '7 de Diciembre - Abierto (DOMINGO)' });
  assert.throws(() => parseExceptions(badSunday, options.today), /ambiguo/);
});

test('contradictory or unsupported rules stop a refresh before writes', () => {
  assert.throws(() => parseExceptions(row({ festivos: 'Cerrado' }), options.today), /inconsistentes/);
  assert.throws(() => buildDirectory([row({ cierre: 'Cerrado por obras' })], {}, options), /cierre/);
  const r = row({ servicios: '<span title="Servicio desconocido"></span>' });
  assert.throws(() => buildDirectory([r], { [r.codtda]: place(r) }, options), /servicio/);
});

test('new/moved stores, distant addresses, different cities and contradictory CPs fail validation', () => {
  const r = row(), p = place(r);
  assert.throws(() => validatePlace(r, null), /nueva/);
  assert.throws(() => validatePlace(row({ latitude: '40.401' }), p), /modificada/);
  for (const change of [{ muni: 'Getafe' }, { lat: 41 }, { postalCode: '45001' }, { postalCode: '' }])
    assert.throws(() => validatePlace(r, { ...p, result: { ...p.result, ...change } }), /validar/);
});

test('identity, provenance and unknown amenities survive normalization; duplicate icons are deduplicated', () => {
  const r = row(), d = buildDirectory([r], { [r.codtda]: place(r) }, options), store = d.stores[0];
  assert.equal(store.external_id, '001088'); assert.equal(store.phone, null); assert.equal(store.has_parking, null);
  assert.equal(store.has_ready_meals, true); assert.deepEqual(store.services, ['a_comer', 'amazon_locker']);
  assert.equal(store.hours_text.postal_source, place(r).source);
  assertDirectory(d, { minStores: 1 });
  assert.throws(() => assertDirectory(d, { minStores: 2 }), /cobertura/);
  assert.throws(() => assertDirectory(d, { minStores: 1, previousIds: ['001088', '001089'] }), /cobertura/);
  assert.throws(() => buildDirectory([r, r], { [r.codtda]: place(r) }, options), /repetido/);
});

test('HTML listing count and official detail links are mandatory', () => {
  const r = { ...row(), municipioFormateado: 'madrid', direccionFormateada: 'calle-uno' };
  const data = JSON.stringify([r]).replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  const html = `<div data-stores-qty="1.0" data-locations="${data}"></div><a href="/encuentra-tu-tienda/comunidad-de-madrid/madrid/calle-uno.html">Ficha</a>`;
  assert.equal(parseDirectory(html)[0].codtda, r.codtda);
  assert.throws(() => parseDirectory(html.replace('1.0', '2.0')), /incompleto/);
  assert.throws(() => parseDirectory(html.replace('href="/encuentra-tu-tienda/comunidad-de-madrid/madrid/calle-uno.html"', 'href="/otra.html"')), /ambigua/);
});
