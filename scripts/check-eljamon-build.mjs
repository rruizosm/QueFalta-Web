// Check the actual output and sitemap from build-eljamon-tiendas.mjs.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve('dist-eljamon');
const base = path.join(root, 'supermercados/eljamon/tiendas');
const snapshot = JSON.parse(await readFile('outputs/eljamon/directory.json', 'utf8'));
async function walk(folder) {
  const files = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) files.push(...await walk(file));
    else if (entry.name === 'index.html') files.push(file);
  }
  return files;
}
const sitemap = (await Promise.all((await readdir(root)).filter((s) => /^sitemap.*\.xml$/.test(s)).map((s) => readFile(path.join(root, s), 'utf8')))).join('');
const files = await walk(base);
const urlOf = (file) => `/${path.relative(root, file).split(path.sep).join('/').replace(/index\.html$/, '')}`;
const urls = new Set(files.map(urlOf));
let stores = 0, indexed = 0, seasonal = 0, missing = 0;
for (const file of files) {
  const html = await readFile(file, 'utf8');
  const url = `https://quefalta.es${urlOf(file)}`;
  assert.equal((html.match(/<h1\b/g) || []).length, 1, file);
  assert(html.includes(`href="${url}"`), `canonical ${file}`);
  const noindex = /<meta[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html);
  assert.equal(sitemap.includes(`<loc>${url}</loc>`), !noindex, `sitemap ${url}`);
  if (!noindex) indexed++;
  assert(!/href="tel:|"telephone"|Listo para comer|comprobados a diario/.test(html), file);
  for (const [, href] of html.matchAll(/href="(\/supermercados\/eljamon\/tiendas\/[^"#]*)"/g)) assert(urls.has(href), `enlace roto ${href}`);
  if (path.relative(base, file).split(path.sep).length !== 4) continue;
  stores++;
  const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const shop = schemas.find((s) => s['@type'] === 'GroceryStore');
  assert(shop); assert.equal(shop.telephone, undefined); assert.equal(shop.openingHoursSpecification, undefined);
  assert(Number.isFinite(shop.geo.latitude) && Number.isFinite(shop.geo.longitude));
  assert(html.includes('maps/dir/')); assert(html.includes('data-week-calendar='));
  if (html.includes('Cerrada temporalmente')) seasonal++;
  if (html.includes('La fuente oficial no publica un horario para esta tienda')) missing++;
}
assert.equal(stores, snapshot.stores.length);
assert.equal(seasonal, 1); assert.equal(missing, 1);
const supermarkets = await readFile(path.join(root, 'supermercados/index.html'), 'utf8');
assert(supermarkets.includes('href="/supermercados/eljamon/tiendas/"'));
console.log(`El Jamón: ${files.length} páginas compiladas, ${stores} fichas, ${indexed} URLs indexables en sitemap; enlaces, calendario, JSON-LD, cierre temporal y ausencia de horario OK.`);
