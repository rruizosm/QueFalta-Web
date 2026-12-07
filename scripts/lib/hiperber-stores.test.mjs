import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertDirectory, branchName, buildDirectory, cleanAddress, locate, normalizeCity, normalizeStore, titleCase,
} from './hiperber-stores.mjs';

const row = (over = {}) => ({
  id: '157', title: 'Hiperber Logística Y Distribución - Altabix  II', street: 'Bernabe Del Campo La Torre 3-5',
  city: 'Elche', state: 'Alicante', postal_code: '03202', lat: '38.2721007', lng: '-0.6895283',
  open_hours: '{"mon":"0","tue":"0","wed":"0","thu":"0","fri":"0","sat":"0","sun":"0"}', ...over,
});
const options = { today: '2026-12-05', syncedAt: '2026-12-05T06:00:00Z' };

test('nombre de la tienda sin la razón social', () => {
  assert.equal(branchName('Hiperber Logística Y Distribución - Altabix  II'), 'Altabix II');
  assert.equal(branchName('Hiperber Logística Y Distribución - Novelda IIi'), 'Novelda III');
  assert.equal(branchName('Hiperber Logística Y Distribución -  Las Bayas'), 'Las Bayas');
  assert.equal(branchName('Hiperber Logística Y Distribución - Alamoradi II'), 'Almoradí II');
});

test('municipios: grafía oficial, nombres dobles y pedanías de Elche', () => {
  assert.deepEqual(normalizeCity('Elche'), { city: 'Elche/Elx', locality: null, known: true });
  assert.deepEqual(normalizeCity('La Hoya  (Elche)'), { city: 'Elche/Elx', locality: 'La Hoya', known: true });
  assert.deepEqual(normalizeCity('Torrellano (Elche)'), { city: 'Elche/Elx', locality: 'Torrellano', known: true });
  assert.equal(normalizeCity('San Juan').city, "Sant Joan d'Alacant");
  assert.equal(normalizeCity('Almoradi').city, 'Almoradí');
  assert.deepEqual(normalizeCity('Pilar De La Horadada'), { city: 'Pilar de la Horadada', locality: null, known: true });
  assert.equal(normalizeCity('VILLAJOYOSA').known, false);
  assert.equal(titleCase('MONFORTE DEL CID'), 'Monforte del Cid');
});

test('dirección: barra invertida y espacios', () => {
  assert.equal(cleanAddress('C\\San Isidro, 15'), 'C/ San Isidro, 15');
  assert.equal(cleanAddress('Camí  El Pontet Nº 1 Bajo'), 'Camí El Pontet Nº 1 Bajo');
});

test('la pedanía va con la dirección', () => {
  const { store } = normalizeStore(row({ id: '168', city: 'Las Bayas', street: 'Av. de Elche, 16', postal_code: '03292' }), options);
  assert.equal(store.city, 'Elche/Elx');
  assert.equal(store.address, 'Av. de Elche, 16 (Las Bayas)');
  assert.equal(store.name, 'Altabix II');
  assert.equal(store.hours_text, null);
});

test('ubicación corregida solo si Hiperber mantiene el dato publicado', () => {
  const dolores = row({ id: '154', street: 'Dtor. Marañon 20 Y Elche 4-1', city: 'Dolores', postal_code: '03150', lat: '38.2709449', lng: '-0.6875977' });
  assert.deepEqual(locate(dolores), { latitude: 38.139832, longitude: -0.769381, fixed: true });
  assert.equal(locate({ ...dolores, lat: '38.14', lng: '-0.77' }).fixed, false);
  assert.equal(locate(row({ lat: '0', lng: '0' })), null);
});

test('rechaza fichas sin datos y avisa de horarios publicados', () => {
  assert.equal(normalizeStore(row({ postal_code: '3202' }), options).reason, 'datos');
  const dir = buildDirectory([row(), row(), row({ id: '158', open_hours: '{"mon":"09:00 - 21:30"}' })], options);
  assert.equal(dir.stores.length, 2);
  assert.equal(dir.rejected, 1);
  assert.deepEqual(dir.withHours, ['158 Elche']);
});

test('comprobaciones del directorio', () => {
  const rows = Array.from({ length: 70 }, (_, i) => row({ id: String(100 + i) }));
  const dir = buildDirectory(rows, options);
  assert.doesNotThrow(() => assertDirectory(dir, { previousCount: 70 }));
  assert.throws(() => assertDirectory(dir, { minStores: 71 }), /solo 70/);
  assert.throws(() => assertDirectory(dir, { previousCount: 80 }), /publicadas/);
  const located = buildDirectory(rows.map((r, i) => (i < 3 ? { ...r, lat: '' } : r)), options);
  assert.throws(() => assertDirectory(located), /sin coordenadas/);
});
