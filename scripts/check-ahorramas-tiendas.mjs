import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const output = path.resolve(process.env.QF_OUT_DIR || 'dist-ahorramas');
const base = path.join(output, 'supermercados/ahorramas/tiendas');
async function walk(dir) {
  const files = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...await walk(p));
    else if (e.name === 'index.html') files.push(p);
  }
  return files;
}
const files = await walk(base);
const pagePath = (f) => `/${path.relative(output, f).split(path.sep).join('/').replace(/index\.html$/, '')}`;
const paths = new Set(files.map(pagePath));
let shops = 0, unknown = 0, canary = 0, provinces = 0, cities = 0, special = 0;
const indexed = [];
for (const file of files) {
  const html = await readFile(file, 'utf8'), url = `https://quefalta.es${pagePath(file)}`;
  assert(html.includes(`href="${url}"`), `canonical ${file}`);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, file);
  assert.doesNotMatch(html, /href="tel:|"telephone"|913\s?68\s?78\s?57|Teléfono de contacto/i, file);
  assert.doesNotMatch(html, /comprobados a diario|Lo comprobamos cada día|Listo para comer|(?:query|destination)=null/, file);
  for (const [, href] of html.matchAll(/href="(\/supermercados\/ahorramas\/tiendas\/[^"#]*)"/g)) assert(paths.has(href), `Enlace roto ${href}`);
  const depth = path.relative(base, file).split(path.sep).length;
  if (depth === 4) {
    shops++;
    assert.match(html, /data-week-calendar=/); assert.match(html, /maps\/dir\//);
    const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const grocery = schemas.find((s) => s['@type'] === 'GroceryStore');
    assert(grocery, file); assert.equal(grocery.address.addressCountry, 'ES'); assert.equal(grocery.telephone, undefined);
    assert.equal(grocery.openingHoursSpecification, undefined, 'Do not claim a weekly schedule is a confirmed dated schedule');
    assert(Number.isFinite(grocery.geo.latitude)); assert(Number.isFinite(grocery.geo.longitude));
    const tz = /^(35|38)/.test(grocery.address.postalCode) ? 'Atlantic/Canary' : 'Europe/Madrid';
    assert(html.includes(`data-tz="${tz}"`), file);
    if (tz === 'Atlantic/Canary') canary++;
    assert.match(html, /horario habitual/);
    assert.doesNotMatch(html, /<span>Aparcamiento<\/span>|<span>Apertura<\/span>|Listo para comer/);
    assert.match(html, /CartoCiudad/);
    assert.match(html, /Instituto Geográfico Nacional/);
    const match = html.match(/data-week-hours="([^"]*)"/);
    assert(match, file);
    const days = JSON.parse(match[1].replaceAll('&#34;', '"').replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
    if (days.length === 0) unknown++;
    if (days.some((d) => d[4] === 'SPECIAL')) special++;
  } else if (depth === 3) cities++;
  else if (depth === 2) provinces++;
  if (!/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html)) indexed.push(url);
}
assert.equal(shops, 300); assert.equal(canary, 0); assert.equal(unknown, 0); assert(special > 0);
const root = await readFile(path.join(base, 'index.html'), 'utf8');
assert.match(root, new RegExp(`${shops} tiendas`));
assert.match(root, /CartoCiudad/);
assert.match(await readFile(path.join(output, 'supermercados/index.html'), 'utf8'), /href="\/supermercados\/ahorramas\/tiendas\/"/);
const sitemap = (await Promise.all((await readdir(output)).filter((f) => /^sitemap-.*\.xml$/.test(f)).map((f) => readFile(path.join(output, f), 'utf8')))).join('');
for (const url of indexed) assert(sitemap.includes(`<loc>${url}</loc>`), `Falta en sitemap ${url}`);
console.log(`OK Ahorramás: ${files.length} páginas (${shops} fichas, ${cities} municipios, ${provinces} provincias), ${canary} canarias, ${unknown} sin horarios, ${special} con excepciones. Canonicals, navegación, calendario, mapa y sitemap correctos; sin teléfonos.`);
