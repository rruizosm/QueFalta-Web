// Run build-bm-tiendas.mjs first. Verify the actual Astro output/sitemap.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve('dist-bm');
const base = path.join(root, 'supermercados/bm/tiendas');
async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(file));
    else if (entry.name === 'index.html') files.push(file);
  }
  return files;
}
const sitemap = (await Promise.all((await readdir(root)).filter((name) => /^sitemap.*\.xml$/.test(name)).map((name) => readFile(path.join(root, name), 'utf8')))).join('');
let stores = 0, unknownPoints = 0, indexed = 0;
const files = await walk(base);
for (const file of files) {
  const html = await readFile(file, 'utf8');
  const url = `https://quefalta.es/${path.relative(root, file).split(path.sep).join('/').replace(/index\.html$/, '')}`;
  assert(html.includes(`href="${url}"`), `canonical ${file}`);
  const noindex = /<meta[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html);
  assert.equal(sitemap.includes(`<loc>${url}</loc>`), !noindex, `sitemap ${url}`);
  if (!noindex) indexed++;
  if (path.relative(base, file).split(path.sep).length !== 4) continue;
  stores++;
  const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const shop = schemas.find((s) => s['@type'] === 'GroceryStore');
  assert(shop);
  assert.equal(shop.telephone, undefined);
  assert(!html.includes('href="tel:'));
  assert.equal(shop.openingHoursSpecification, undefined);
  if (!shop.geo) { unknownPoints++; assert(html.includes('No hay coordenadas verificadas')); }
  assert(html.includes('Horario publicado por BM'));
  assert(!html.includes('Listo para comer'));
}
assert.equal(stores, 346);
assert.equal(unknownPoints, 0);
assert.equal(files.length, 504);
const supermarkets = await readFile(path.join(root, 'supermercados/index.html'), 'utf8');
assert(supermarkets.includes('href="/supermercados/bm/tiendas/"'));
console.log(`BM: ${files.length} páginas, ${stores} fichas, ${indexed} URLs indexables presentes en sitemap; ausencia de teléfonos, mapas y enlace desde supermercados OK.`);
