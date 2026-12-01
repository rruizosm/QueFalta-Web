import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const output = path.resolve(process.env.QF_OUT_DIR || 'dist-aldi');
const base = path.join(output, 'supermercados/aldi/tiendas');
async function walk(folder) {
  const files = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) files.push(...await walk(file));
    else if (entry.name === 'index.html') files.push(file);
  }
  return files;
}
const files = await walk(base);
const urlOf = (file) => `/${path.relative(output, file).split(path.sep).join('/').replace(/index\.html$/, '')}`;
const urls = new Set(files.map(urlOf)), indexed = [];
let shops = 0, provinces = 0, cities = 0, unknown = 0, canary = 0;
for (const file of files) {
  const html = await readFile(file, 'utf8');
  const level = path.relative(base, file).split(path.sep).length;
  assert.equal((html.match(/<h1\b/g) || []).length, 1, file);
  assert(html.includes(`href="https://quefalta.es${urlOf(file)}"`), `canonical ${file}`);
  assert.doesNotMatch(html, /href="tel:|"telephone"|Listo para comer|comprobados a diario/, file);
  for (const [, href] of html.matchAll(/href="(\/supermercados\/aldi\/tiendas\/[^"#]*)"/g)) assert(urls.has(href), `enlace roto ${href}`);
  if (level === 4) {
    shops++;
    assert.match(html, /data-chain="aldi"/);
    assert.match(html, /maps\/dir\//);
    assert.match(html, /data-week-calendar=/);
    const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const grocery = schemas.find((s) => s['@type'] === 'GroceryStore');
    assert(grocery, file);
    assert.equal(grocery.address.addressCountry, 'ES');
    assert(Number.isFinite(grocery.geo.latitude) && Number.isFinite(grocery.geo.longitude), file);
    const isCanary = /^(35|38)/.test(grocery.address.postalCode);
    assert(html.includes(`data-week-calendar="${isCanary ? 'Atlantic/Canary' : 'Europe/Madrid'}"`), file);
    if (isCanary) canary++;
    if (!grocery.openingHoursSpecification.length) {
      unknown++;
      assert.match(html, /Sin horario publicado/);
      assert.doesNotMatch(html, /Cerrada temporalmente|Próxima apertura|Aún sin abrir/);
    }
  } else if (level === 3) cities++;
  else if (level === 2) provinces++;
  if (!/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html)) indexed.push(`https://quefalta.es${urlOf(file)}`);
}
assert(shops >= 500 && unknown <= shops * 0.02 && canary > 0);
const supermarkets = await readFile(path.join(output, 'supermercados/index.html'), 'utf8');
assert.match(supermarkets, /href="\/supermercados\/aldi\/tiendas\/"/);
const sitemap = (await Promise.all((await readdir(output)).filter((f) => /^sitemap-.*\.xml$/.test(f)).map((f) => readFile(path.join(output, f), 'utf8')))).join('');
for (const url of indexed) assert(sitemap.includes(`<loc>${url}</loc>`), `falta en sitemap ${url}`);
console.log(`OK Aldi: ${files.length} páginas, ${shops} tiendas, ${cities} municipios, ${provinces} provincias; ${unknown} sin horario, ${canary} en Canarias; mapas, enlaces, canonical, schema y sitemap correctos.`);
