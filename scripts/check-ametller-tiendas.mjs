// Validate the rendered directory, including every shop and its public metadata.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const output = path.resolve(process.env.QF_OUT_DIR || 'dist');
const base = path.join(output, 'supermercados/ametller/tiendas');
async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(target));
    else if (entry.name === 'index.html') files.push(target);
  }
  return files;
}
const files = await walk(base);
let shops = 0, municipalities = 0, provinces = 0;
const indexed = [];
for (const file of files) {
  const html = await readFile(file, 'utf8');
  const relative = path.relative(base, file).split(path.sep);
  assert.doesNotMatch(html, /href="tel:|"telephone"|900\s?052\s?855/, file);
  assert.doesNotMatch(html, /comprobados a diario|Lo comprobamos cada día|Listo para comer/, file);
  assert.match(html, /Ametller Origen/);
  if (relative.length === 4) {
    shops++;
    assert.match(html, /data-chain="ametller"/);
    assert.match(html, /data-week-calendar=/);
    assert.match(html, /maps\/dir\//);
    const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const grocery = schemas.find((s) => s['@type'] === 'GroceryStore');
    assert(grocery, file);
    assert.equal(grocery.address.addressCountry, 'ES');
    assert(grocery.geo.latitude > 40 && grocery.geo.longitude > 0);
    assert(grocery.openingHoursSpecification.length >= 7);
    assert.equal(grocery.telephone, undefined);
  } else if (relative.length === 3) municipalities++;
  else if (relative.length === 2) provinces++;
  if (!/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html)) {
    indexed.push(`https://quefalta.es/${path.relative(output, file).split(path.sep).join('/').replace(/index\.html$/, '')}`);
  }
}
assert(shops >= 140, `Solo ${shops} fichas`);
assert.equal(provinces, 4);
const indexHtml = await readFile(path.join(base, 'index.html'), 'utf8');
assert.match(indexHtml, new RegExp(`${shops} tiendas`));
const supermarkets = await readFile(path.join(output, 'supermercados/index.html'), 'utf8');
assert.match(supermarkets, /href="\/supermercados\/ametller\/tiendas\/"/);
const sitemapFiles = (await readdir(output)).filter((f) => /^sitemap-.*\.xml$/.test(f));
const sitemap = (await Promise.all(sitemapFiles.map((f) => readFile(path.join(output, f), 'utf8')))).join('');
for (const url of indexed) assert(sitemap.includes(`<loc>${url}</loc>`), `Falta en sitemap ${url}`);
console.log(`OK Ametller: ${files.length} páginas (${shops} fichas, ${municipalities} municipios, ${provinces} provincias y directorio), ${indexed.length} indexables; sin teléfonos, mapas y calendarios presentes.`);
