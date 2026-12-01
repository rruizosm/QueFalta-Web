import test from 'node:test';
import assert from 'node:assert/strict';
import { parseProvince, provinceLinks, parseHours, buildDirectory, assertDirectory, isoDate } from './eroski-stores.mjs';

const sample = (extra = {}) => ({ id: 110763, store: 'EROSKI/center SAN ISIDRO', address: 'San Isidro Kalea 3', city: 'Bilbao', zip: '48007',
  lat: '43.259803', lng: '-2.913051', phone: '944135642', permalink: 'https://www.eroski.es/localizador-de-tiendas/supermercado/bizkaia/bilbao/eroskicenter-san-isidro/',
  horario1: ['09:30-21:30'], horario2: ['09:30-21:30'], horario3: ['09:30-21:30'], horario4: ['09:30-21:30'], horario5: ['09:30-21:30'], horario6: ['09:30-21:30'], horario7: ['cerrado'],
  dias_cerrado: '08/12/2026,25/12/2026', horario_exc: [''], ...extra });
const options = { today: '2026-11-28', syncedAt: '2026-11-28T12:00:00Z' };

test('lee JSON de atributos escapados y enlaces provinciales únicos', () => {
  assert.deepEqual(parseProvince(`<div data-stores='[{"store":"O&#039;Donnell &amp; Cía"}]'>`), [{ store: "O'Donnell & Cía" }]);
  const link = 'https://www.eroski.es/tiendas/buscador-de-tiendas/bizkaia/';
  assert.deepEqual(provinceLinks(`<a href="${link}">a</a><a href="${link}">b</a>`), [link]);
  assert.throws(() => parseProvince('<html>error</html>'));
});
test('interpreta tramos partidos, medianoche y cierres; rechaza horas inválidas', () => {
  assert.equal(parseHours(['09:00-14:00, 17:00-20:30']).opens_2, '17:00');
  assert.equal(parseHours('22:00-02:00').closes, '02:00');
  assert.equal(parseHours('00:00-24:00').status, 'open');
  assert.equal(parseHours('cerrado').status, 'closed');
  for (const bad of ['09:00-26:00', '09:00-14:00, 13:00-17:00', '', 'consultar', '24:00-08:00']) assert.equal(parseHours(bad), null);
});
test('un cierre explícito prevalece sobre la semana y conserva fechas de domingo', () => {
  const dir = buildDirectory([sample()], options);
  assert.equal(dir.hours.find((h) => h.date === '2026-12-08').status, 'closed');
  assert.equal(dir.hours.find((h) => h.date === '2026-12-08').special_code, 'C');
  assert.equal(dir.hours.find((h) => h.date === '2026-11-29').status, 'closed');
  assert.equal(dir.hours.find((h) => h.date === '2026-11-30').opens, '09:30');
  assert.equal(dir.stores[0].has_parking, null);
  assert.equal(dir.stores[0].format, 'center');
});
test('excluye negocios y Gibraltar, incluso si el país de origen es erróneo', () => {
  const dir = buildDirectory([sample(), sample({ id: 2, permalink: 'https://www.eroski.es/localizador-de-tiendas/gasolinera/bizkaia/a/b/' }),
    sample({ id: 3, permalink: 'https://www.eroski.es/localizador-de-tiendas/supermercado/gibraltar/gibraltar/eroski/' })], options);
  assert.equal(dir.stores.length, 1); assert.equal(dir.excluded.length, 2);
});
test('aborta ante ubicaciones, duplicados, fechas o excepciones sin interpretar', () => {
  assert.throws(() => buildDirectory([sample({ zip: 'GX11 1AA' })], options));
  assert.throws(() => buildDirectory([sample(), sample()], options));
  assert.throws(() => buildDirectory([sample({ horario_exc: ['Cerrado por reforma'] })], options));
  assert.throws(() => isoDate('31/02/2026'));
  assert.throws(() => isoDate('2026-12-25'));
});
test('no publica directorios parciales ni horarios desconocidos', () => {
  const dir = buildDirectory([sample({ horario1: ['consultar'] })], options);
  assert.ok(!dir.hours.some((h) => h.date === '2026-11-30'));
  assert.throws(() => assertDirectory(dir, { minStores: 1 }));
  assert.throws(() => assertDirectory(buildDirectory([sample()], options), { minStores: 2 }));
});
test('no inventa una apertura en festivo si falta una excepción confirmada', () => {
  const dir = buildDirectory([sample({ dias_cerrado: '25/12/2026' })], options);
  assert.ok(!dir.hours.some((h) => h.date === '2026-12-08'));
  assert.equal(dir.hours.find((h) => h.date === '2026-12-25').status, 'closed');
});
