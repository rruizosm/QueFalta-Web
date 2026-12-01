import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import { fechasSemana, horarioSemana } from '../src/lib/tiendasSemana.js';

assert.deepEqual(fechasSemana('2026-11-29'), [
  '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29',
]);
assert.equal(fechasSemana('2026-11-30')[0], '2026-11-30');
assert.deepEqual([fechasSemana('2027-01-01')[0], fechasSemana('2027-01-01')[6]], ['2026-12-28', '2027-01-03']);
assert.equal(fechasSemana('2028-03-01')[1], '2028-02-29');
assert.equal(fechasSemana('2026-03-29')[6], '2026-03-29');
assert.equal(fechasSemana('2026-10-25')[6], '2026-10-25');
const open = (date) => [date, 'o', '09:00', '21:00', null, null, null];
assert.equal(horarioSemana([open('2026-11-30')], '2026-11-29').filter(({ day }) => day).length, 0);

// Ejecutar el script real del componente: pestaña abierta el domingo, lunes,
// fallo de red y posterior recuperación, sin depender de un nuevo build.
const component = await readFile('src/components/tiendas/HorarioSemana.astro', 'utf8');
const script = component.match(/<script>([\s\S]*?)<\/script>/)[1];
const bundle = await build({
  stdin: { contents: script, loader: 'ts', resolveDir: `${process.cwd()}/src/components/tiendas` },
  bundle: true, platform: 'browser', format: 'iife', write: false,
  plugins: [{ name: 'public-api-fixture', setup(b) {
    b.onLoad({ filter: /[\\/]comparadorApi\.js$/ }, () => ({ contents: 'export const rest = (...args) => globalThis.testRest(...args);' }));
  } }],
});
class Element {
  dataset = {};
  children = [];
  classes = new Set();
  classList = { toggle: (name, enabled) => enabled ? this.classes.add(name) : this.classes.delete(name) };
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  closest() { return { querySelectorAll: () => [badge] }; }
}
const badge = new Element();
const list = new Element();
list.dataset = {
  weekCalendar: 'Europe/Madrid', chain: 'bonarea', store: '123', status: 'open',
  weekHours: JSON.stringify([open('2026-11-28'), open('2026-11-29'), open('2026-11-30')]),
};
let now = '2026-11-29T22:59:00Z';
let interval;
let fail = false;
let requests = [];
const listeners = {};
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return new Date(now).getTime(); }
}
runInNewContext(bundle.outputFiles[0].text, {
  Date: Clock, Intl, URLSearchParams, AbortSignal, Event,
  document: {
    querySelectorAll: () => [list], createElement: () => new Element(),
    addEventListener: (event, callback) => { listeners[event] = callback; },
    dispatchEvent() {}, hidden: false,
  },
  setInterval: (callback) => { interval = callback; },
  testRest: async (path) => {
    requests.push(path);
    if (fail) throw new Error('offline');
    const date = now < '2026-11-29T23:00:00Z' ? '2026-11-29' : '2026-11-30';
    return [{ date, status: 'open', opens: '09:00:00', closes: '21:00:00', special_code: null }];
  },
});
const settle = () => new Promise(setImmediate);
await settle();
assert.equal(list.children.length, 7);
assert.equal(list.children[0].dataset.date, '2026-11-23');
assert.equal(list.children[6].dataset.date, '2026-11-29');
assert.equal(list.children[0].children[1].textContent, 'Sin horario publicado');
assert.equal(list.children[6].classes.has('is-today'), true);
assert.equal(new URLSearchParams(requests[0].split('?')[1]).get('chain'), 'eq.bonarea');

now = '2026-11-29T23:00:00Z'; // Ya es lunes en Madrid.
fail = true;
interval();
await settle();
assert.equal(list.children.length, 7);
assert.equal(list.children[0].dataset.date, '2026-11-30');
assert.equal(list.children[6].dataset.date, '2026-12-06');
assert.ok(list.children.every((row) => row.children[1].textContent === 'Sin horario publicado'));

fail = false;
interval();
await settle();
assert.equal(list.children[0].children[1].textContent, '9:00 – 21:00');
assert.equal(list.children[0].classes.has('is-today'), true);
assert.equal(JSON.parse(badge.dataset.hours)[0][0], '2026-11-30');
assert.match(new URLSearchParams(requests.at(-1).split('?')[1]).get('and'), /date.lte.2026-12-06/);
const count = requests.length;
interval();
await settle();
assert.equal(requests.length, count);
now = '2026-11-29T23:06:00Z';
listeners.visibilitychange();
await settle();
assert.equal(requests.length, count + 1);
console.log('OK: lunes–domingo, año nuevo, año bisiesto, cambios de hora, cambio de semana, ausencia de datos y recuperación de red.');
