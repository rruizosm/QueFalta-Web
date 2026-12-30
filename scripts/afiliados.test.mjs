// npm run afiliados:check — enlaces de Awin, textos y cuándo sale el botón de la cesta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { AWIN_LINKS, errorDeEnlace, validarEnlaces } from '../src/data/afiliados.js';
import { carrefourEnCesta } from '../src/lib/ctaCarrefour.js';

const BASE = 'https://www.awin1.com/cread.php?awinmid=25399&awinaffid=3183584';
const UED = '&ued=https%3A%2F%2Fwww.carrefour.es%2F';

test('los enlaces pegados son de Carrefour, nuestros y con su clickref', () => {
  validarEnlaces();
  const usados = Object.values(AWIN_LINKS).filter(Boolean);
  assert.equal(new Set(usados).size, usados.length, 'dos superficies comparten enlace');
  for (const [k, v] of Object.entries(AWIN_LINKS)) if (!v) console.log(`  pendiente de pegar: ${k}`);
});

test('se rechaza lo que no vale', () => {
  assert.equal(errorDeEnlace('lista-cesta', `${BASE}&clickref=lista-cesta${UED}`), null);
  assert.ok(errorDeEnlace('lista-cesta', `${BASE}${UED}`));
  assert.ok(errorDeEnlace('lista-cesta', `${BASE}&clickref=perfil-social${UED}`));
  assert.ok(errorDeEnlace('lista-cesta', 'https://tidd.ly/abc'));
  assert.ok(errorDeEnlace('lista-cesta', `${BASE.replace('25399', '1')}&clickref=lista-cesta${UED}`));
  assert.throws(() => validarEnlaces({ 'lista-cesta': `${BASE}${UED}` }));
});

// Lista de Mercadona a 10 €; `m`: coste de cada producto en las demás.
const fila = (m, price = 10, store = 'mercadona', qty = 1) => ({
  item: { store, id: '1', qty },
  entry: { own: { price }, matches: Object.fromEntries(Object.entries(m).map(([k, c]) => [k, c == null ? null : { cost: c }])) },
});
const TIENDAS = ['mercadona', 'carrefour', 'dia'];

test('dice si Carrefour gana o cuánto cuesta de más, sin límite', () => {
  assert.equal(carrefourEnCesta([fila({ carrefour: 9, dia: 11 })], TIENDAS).gana, true);
  const cerca = carrefourEnCesta([fila({ carrefour: 10.4, dia: 11 })], TIENDAS);
  assert.equal(cerca.rival, 'mercadona');
  assert.ok(Math.abs(cerca.extra - 0.4) < 1e-9);
  const caro = carrefourEnCesta([fila({ carrefour: 15, dia: 8 })], TIENDAS);
  assert.deepEqual([caro.gana, caro.rival, caro.extra], [false, 'dia', 7]);
});

test('las unidades cuentan', () => {
  const rows = [fila({ carrefour: 9, dia: 20 }, 10), fila({ carrefour: 12, dia: 20 }, 10, 'mercadona', 5)];
  const r = carrefourEnCesta(rows, TIENDAS);
  assert.deepEqual([r.rival, r.extra], ['mercadona', 9]);
});

test('no compara si faltan datos o Carrefour vende poco de la lista', () => {
  const ok = fila({ carrefour: 9, dia: 11 });
  assert.equal(carrefourEnCesta([], TIENDAS), null);
  assert.equal(carrefourEnCesta([ok, { item: ok.item, entry: null }], TIENDAS), null, 'cargando');
  assert.equal(carrefourEnCesta([fila({ carrefour: 9 })], TIENDAS), null, 'Dia no respondió');
  assert.equal(carrefourEnCesta([ok, fila({ carrefour: null, dia: 11 })], TIENDAS), null, 'cobertura del 50 %');
});

test('una cadena que vende poco de la lista no decide', () => {
  const rows = [fila({ carrefour: 9, dia: 1 }), fila({ carrefour: 9, dia: null }), fila({ carrefour: 9, dia: null })];
  assert.equal(carrefourEnCesta(rows, TIENDAS).gana, true);
});

test('cada enlace de afiliado del código lleva rel="sponsored nofollow noopener"', async () => {
  const files = (await readdir('src', { recursive: true })).filter((f) => /\.(astro|jsx)$/.test(f));
  let n = 0;
  for (const f of files) {
    const src = await readFile(`src/${f}`, 'utf8');
    for (const [tag] of src.matchAll(/<a\b[^>]*?(?:affiliateUrl|amazonUrl|data-merchant)[^>]*>/g)) {
      n += 1;
      assert.match(tag, /rel="sponsored nofollow noopener"/, `${f}: ${tag.slice(0, 120)}`);
    }
  }
  assert.ok(n >= 6, `solo se han encontrado ${n} enlaces`);
});

test('ninguna página dice que no estamos afiliados', async () => {
  const files = (await readdir('src', { recursive: true })).filter((f) => /\.(astro|jsx|js|mdx)$/.test(f));
  for (const f of files) {
    assert.doesNotMatch(await readFile(`src/${f}`, 'utf8'), /no est[áà] afiliad|no afilia[dt]/i, f);
  }
});

// Estos fallos no los ve el build si ninguna página generada pasa por ahí.
test('la ficha con enlace de afiliado se pinta entera (es y ca)', async () => {
  const { createServer } = await import('vite');
  const server = await createServer({ configFile: false, logLevel: 'silent', server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } });
  try {
    const { default: Ficha } = await server.ssrLoadModule('/src/components/ficha/Ficha.jsx');
    const { createElement } = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const detail = { id: '1', store: 'carrefour', name: 'Café', price: 2, affiliateUrl: 'https://www.awin1.com/pclick.php?p=1&a=3183584&m=25399', info: {}, images: [], nutrition: null };
    const page = { store: 'carrefour', id: '1', detail, same: [], similar: [], similarStores: [], related: [] };
    for (const [lang, texto] of [['es', 'Completa la compra online en Carrefour'], ['ca', 'Completa la compra en línia a Carrefour']]) {
      const html = renderToStaticMarkup(createElement(Ficha, { page, updated: '2026-12-30', lang }));
      assert.ok(html.includes(texto), lang);
      assert.match(html, /href="[^"]*pclick\.php\?p=1&amp;a=3183584&amp;m=25399"[^>]*rel="sponsored nofollow noopener"/);
    }
  } finally { await server.close(); }
});
