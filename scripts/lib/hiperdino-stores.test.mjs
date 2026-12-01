import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWeek, addressParts, detail, listing, buildDirectory, assertDirectory, isHoliday } from './hiperdino-stores.mjs';
const settings = { today: '2026-11-28', syncedAt: '2026-11-28T12:00:00Z' };
const row = { id: '257', name: 'HIPERDINO 7 PALMAS', address: 'C/ Fondos de Segura, s/n, 35019, Las Palmas de Gran Canaria - Las Palmas', hours: 'Lunes a sábado 08:30 - 22:00', phone: '928422162 / 928422187', lat: '28.1064', lon: '-15.4538', sections: 'Ecológico, Comidas preparadas para llevar', services: 'Aparcamiento y Servicio a domicilio.' };
test('weekly ranges, Sundays and midnight; unmentioned days remain unknown', () => {
  const { week, issues } = parseWeek('De lunes a sábado de 8:30h a 22:00h - Domingos y festivos de 9:00h a 24:00h');
  assert.deepEqual(issues, []);
  assert.equal(week[0].opens, '08:30');
  assert.equal(week[6].closes, '24:00');
  assert.equal(parseWeek(row.hours).week[6], null);
  assert.equal(parseWeek('08:30h a 21:30h').week.filter(Boolean).length, 0);
  assert.equal(parseWeek('Lunes a domingo 08:00-22:00 excepto agosto').week.filter(Boolean).length, 0);
  assert.throws(() => parseWeek('Lunes a domingo 22:00-08:00'));
});
test('localities map to municipalities; duplicated CP stays in address', () => {
  assert.equal(addressParts('Via Suïsa 2, 07458, Can Picafort').city, 'Santa Margalida');
  assert.equal(addressParts('Bulevar de Peguera, 07160 Peguera, Illes Balears, 07160, Peguera - Illes Balears').city, 'Calvià');
  assert.equal(addressParts('Calle 2, 38639, Santa Cruz de Tenerife', '346').city, 'San Miguel de Abona');
  assert.equal(addressParts('Calle 1, AD500, Andorra'), null);
});
test('logistics excluded, services preserved, holidays never projected', () => {
  const dir = buildDirectory([row, { ...row, id: '248', name: 'Centro distribución online Güímar' }, { ...row, id: '255', name: 'TIENDA ONLINE PUERTA EUROPA' }], settings);
  assert.equal(dir.stores.length, 1);
  assert.equal(dir.excluded.length, 2);
  assert.equal(dir.stores[0].country, 'ES');
  assert.equal(dir.stores[0].has_parking, true);
  assert.equal(dir.stores[0].has_ready_meals, true);
  assert(dir.stores[0].services.includes('entrega_a_domicilio'));
  assert.equal(dir.stores[0].hours_text.phones.length, 2);
  assert(!dir.hours.some((h) => ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-25', '2027-01-01', '2027-01-06'].includes(h.date)));
  assertDirectory(dir, { minStores: 1 });
  assert.throws(() => assertDirectory(dir, { minStores: 2 }));
  assert.throws(() => buildDirectory([row, row], settings));
  assert(isHoliday('2028-02-01', '35001'));
});
test('missing or outlying coordinates stay unknown, never geocoded by guess', () => {
  for (const geo of [{ lat: '0', lon: '0' }, { lat: '28.99', lon: '13.49' }, { lat: '', lon: '' }]) {
    const s = buildDirectory([{ ...row, ...geo }], settings).stores[0];
    assert.equal(s.latitude, null);
    assert.equal(s.longitude, null);
  }
  const s = buildDirectory([{ ...row, lat: '39.7', lon: '3.1', address: 'Via Suïsa 2, 07458, Can Picafort', name: 'HiperDino Express Blau Blu', phone: '900 230 230' }], settings).stores[0];
  assert.equal(s.hours_text.timezone, 'Europe/Madrid');
  assert.equal(s.format, 'express');
  assert.equal(s.phone, '900230230');
});
test('HTML identities are checked and entities decoded without executing scripts', () => {
  assert.deepEqual(listing('<div class="tienda__item tienda-257"><a href="/tiendas/index/result/?p=37">'), { ids: ['257'], pages: 37 });
  const html = '<section class="page-corporate__tiendas"><h3>HiperDino &amp; más</h3><div class="tienda__item tienda-257" data-lat="28" data-lon="-15"><p><i class="icon-location-pin"></i></span>C/ Uno, 35001, Las Palmas</p><p>Otros sevicios: Aparcamiento</p></section>';
  assert.equal(detail(html, '257').name, 'HiperDino & más');
  assert.equal(detail(html, '257').services, 'Aparcamiento');
  assert.throws(() => detail(html, '258'));
});
