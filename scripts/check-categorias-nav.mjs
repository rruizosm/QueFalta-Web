import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { categoryNavTree } from '../src/lib/categoriasNav.js';

// Slugs de hijos independientes de la ruta del padre (caso Carrefour).
const categories = [
  { id: 'frescos', name: { es: 'Frescos', ca: 'Frescos' }, count: 3 },
  { id: 'bebidas', name: { es: 'Bebidas', ca: 'Begudes' }, count: 1 },
  { id: 'carne', parentId: 'frescos', name: { es: 'Carne', ca: 'Carn' }, count: 2 },
  { id: 'pescado', parentId: 'frescos', name: { es: 'Pescado', ca: 'Peix' }, count: 1 },
  { id: 'carne/pollo', parentId: 'carne', name: { es: 'Pollo', ca: 'Pollastre' }, count: 1 },
];
const tree = categoryNavTree(categories);
assert.deepEqual(tree.map((n) => n.id), ['frescos', 'bebidas']);
assert.deepEqual(tree[0].children.map((n) => n.id), ['carne', 'pescado']);
assert.equal(tree[0].children[0].children[0].id, 'carne/pollo');
assert.equal(categoryNavTree([...categories].reverse())[1].children.length, 2);
assert.deepEqual(categoryNavTree([]), []);
assert.equal(categories[0].children, undefined);

const dir = await mkdtemp(resolve('.categorias-nav-check-'));
try {
  const output = resolve(dir, 'browser.mjs');
  const bundle = await build({ entryPoints: ['src/components/ofertas/OffersBrowser.jsx'], bundle: true,
    platform: 'node', format: 'esm', packages: 'external', write: false, jsx: 'automatic', define: { 'import.meta.env': '{}' } });
  await writeFile(output, bundle.outputFiles[0].text);
  const { default: Browser } = await import(pathToFileURL(output));
  for (const mode of ['ofertas', 'bajadas']) for (const lang of ['es', 'ca']) {
    const root = `/${lang}/${mode}/`;
    const html = renderToString(createElement(Browser, {
      lang, mode, store: 'carrefour', kinds: [], top: [], initial: [], scopedRows: [], total: 0,
      allHref: root, allTotal: 4, categoryPage: 'carne',
      categories: categories.map((c) => ({ ...c, href: `${root}${c.id}/` })),
    }));
    const parent = html.indexOf(`href="${root}frescos/"`);
    const nestedList = html.indexOf('class="cmp-side-sub"', parent);
    const child = html.indexOf(`href="${root}carne/"`);
    const siblingRoot = html.indexOf(`href="${root}bebidas/"`);
    assert.ok(parent < nestedList && nestedList < child && child < siblingRoot);
    assert.equal(html.split(`href="${root}carne/"`).length - 1, 1);
    assert.ok(html.includes('class="ofb-category-child is-on" aria-current="page"'));
    assert.ok(html.includes('aria-expanded="true"'));
    assert.ok(html.includes(lang === 'ca' ? 'Plegar Carn' : 'Contraer Carne'));
    assert.ok(!html.includes('Frescos ›'));
  }
  console.log('OK: árbol con tres niveles, orden, enlaces únicos, selección y plegado en ofertas/bajadas ES/CA');
} finally {
  await rm(dir, { recursive: true, force: true });
}
