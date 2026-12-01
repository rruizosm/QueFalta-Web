// Validate the rendered directory, including every shop and its public metadata.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const output = path.resolve(process.env.QF_OUT_DIR || 'dist');
const base = path.join(output, 'supermercados/hiperdino/tiendas');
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
const paths = new Set(files.map((file) => `/${path.relative(output, file).split(path.sep).join('/').replace(/index\.html$/, '')}`));
let shops = 0, municipalities = 0, provinces = 0;
const indexed = [];
for (const file of files) {
  const html = await readFile(file, 'utf8');
  const relative = path.relative(base, file).split(path.sep);
  const url = `https://quefalta.es/${path.relative(output, file).split(path.sep).join('/').replace(/index\.html$/, '')}`;
  assert(html.includes(`href="${url}"`), `canonical: ${file}`);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, file);
  assert.doesNotMatch(html, /(?:query|destination)=null|latitude":0[,}]|longitude":0[,}]/, file);
  for (const [, href] of html.matchAll(/href="(\/supermercados\/hiperdino\/tiendas\/[^"#]*)"/g)) assert(paths.has(href), `Enlace roto ${href}`);
  assert.doesNotMatch(html, /href="tel:|"telephone"|900\s?230\s?230/, file);
  assert.doesNotMatch(html, /comprobados a diario|Lo comprobamos cada día|Listo para comer/, file);
  assert.match(html, /HiperDino/);
  if (relative.length === 4) {
    shops++;
    assert.match(html, /data-chain="hiperdino"/);
    assert.match(html, /data-week-calendar=/);
    assert.match(html, /maps\/dir\//);
    const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const grocery = schemas.find((s) => s['@type'] === 'GroceryStore');
    assert(grocery, file);
    assert.equal(grocery.address.addressCountry, 'ES');
    assert.match(grocery.address.postalCode, /^(07|35|38)\d{3}$/);
    assert.match(html, new RegExp(`data-tz="${grocery.address.postalCode.startsWith('07') ? 'Europe/Madrid' : 'Atlantic/Canary'}"`));
    if (grocery.geo) { assert(Number.isFinite(grocery.geo.latitude)); assert(grocery.geo.latitude > 27); assert.notEqual(grocery.geo.longitude, 0); } else { assert.match(html, /La fuente no publica coordenadas/); }
    assert.equal(grocery.openingHoursSpecification, undefined); assert.match(html, /horario habitual/);
    assert.equal(grocery.telephone, undefined);
  } else if (relative.length === 3) municipalities++;
  else if (relative.length === 2) provinces++;
  if (!/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html)) {
    indexed.push(`https://quefalta.es/${path.relative(output, file).split(path.sep).join('/').replace(/index\.html$/, '')}`);
  }
}
assert(shops >= 280, `Solo ${shops} fichas`);
assert.equal(provinces, 3);
const indexHtml = await readFile(path.join(base, 'index.html'), 'utf8');
assert.match(indexHtml, new RegExp(`${shops} tiendas`));
const supermarkets = await readFile(path.join(output, 'supermercados/index.html'), 'utf8');
assert.match(supermarkets, /href="\/supermercados\/hiperdino\/tiendas\/"/);
const sitemapFiles = (await readdir(output)).filter((f) => /^sitemap-.*\.xml$/.test(f));
const sitemap = (await Promise.all(sitemapFiles.map((f) => readFile(path.join(output, f), 'utf8')))).join('');
for (const url of indexed) assert(sitemap.includes(`<loc>${url}</loc>`), `Falta en sitemap ${url}`);
console.log(`OK HiperDino: ${files.length} páginas (${shops} fichas, ${municipalities} municipios, ${provinces} provincias y directorio), ${indexed.length} indexables; solo España, sin teléfonos, mapas y calendarios presentes.`);
