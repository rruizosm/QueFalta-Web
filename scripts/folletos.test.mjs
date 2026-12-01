// node --test scripts/folletos.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { longRange, parseAldiIndex, parseAldiRange, parseLidlIndex, parseLidlRange, selectFlyers, shortRange, todayInSpain } from '../src/lib/folletos.js';

test('Aldi: fechas entre dos meses y dentro del mismo', () => {
  assert.deepEqual(parseAldiRange('Nuestras ofertas del 30 de noviembre al 6 de diciembre - ALDI', 2026, 49), { from: '2026-11-30', to: '2026-12-06' });
  assert.deepEqual(parseAldiRange('ofertas del 7 al 13 de diciembre', 2026, 50), { from: '2026-12-07', to: '2026-12-13' });
});

test('Aldi: cambio de año y textos que no cuadran con la semana', () => {
  assert.deepEqual(parseAldiRange('del 28 de diciembre al 3 de enero', 2026, 53), { from: '2026-12-28', to: '2027-01-03' });
  assert.deepEqual(parseAldiRange('del 28 de diciembre al 3 de enero', 2027, 1), null);
  assert.equal(parseAldiRange('del 1 al 7 de marzo', 2026, 49), null);
  assert.equal(parseAldiRange('Folletos ALDI', 2026, 49), null);
});

test('Aldi: enlaces semanales sin repetir', () => {
  const html = '<a href="https://www.aldi.es/folleto/semanal-49-2026.html">a</a><a href="/folleto/semanal-49-2026.html?page=2">b</a><a href="/folleto/semanal-50-2026.html">c</a><a href="/folleto/juguetes-navidad.html">d</a>';
  assert.deepEqual(parseAldiIndex(html).map((f) => f.week), [49, 50]);
});

test('Lidl: fechas del título y enlaces', () => {
  assert.deepEqual(parseLidlRange('30/11/26-6/12/26'), { from: '2026-11-30', to: '2026-12-06' });
  assert.equal(parseLidlRange('Navidad 2026'), null);
  assert.equal(parseLidlRange('31/2/26-6/3/26'), null);
  const link = '<a href="https://www.lidl.es/l/folletos/folleto-bazar-30-11/ar/0">';
  assert.deepEqual(parseLidlIndex(link + link).map((f) => f.slug), ['folleto-bazar-30-11']);
});

test('Se descartan los caducados y alimentación va primero', () => {
  const flyers = [
    { kind: 'bazaar', from: '2026-11-30', to: '2026-12-06' },
    { kind: 'food', from: '2026-12-07', to: '2026-12-13' },
    { kind: 'food', from: '2026-11-30', to: '2026-12-06' },
    { kind: 'food', from: '2026-11-23', to: '2026-11-29' },
  ];
  assert.deepEqual(selectFlyers(flyers, '2026-11-30').map((f) => [f.kind, f.from, f.current]), [
    ['food', '2026-11-30', true], ['bazaar', '2026-11-30', true], ['food', '2026-12-07', false],
  ]);
});

test('Fechas en España y formato', () => {
  assert.equal(todayInSpain(new Date('2026-12-06T23:30:00Z')), '2026-12-07');
  assert.equal(shortRange({ from: '2026-11-30', to: '2026-12-06' }), '30 nov–6 dic');
  assert.equal(longRange({ from: '2026-12-07', to: '2026-12-13' }), 'del 7 al 13 de diciembre');
});

test('Fechas en catalán con artículo apostrofado', () => {
  assert.equal(longRange({ from: '2026-12-01', to: '2026-12-11' }, 'ca'), "de l'1 a l'11 de desembre");
});
