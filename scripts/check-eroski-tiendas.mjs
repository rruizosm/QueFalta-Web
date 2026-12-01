// Verificación del HTML compilado, incluidos los enlaces entre cadenas.
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';

const dist = path.resolve(process.env.QF_OUT_DIR || 'dist');
const root = path.join(dist, 'supermercados/eroski/tiendas');
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((e) => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))).flat();
}
const files = (await walk(root)).filter((p) => p.endsWith('.html'));
const shops = [], targets = new Set();
for (const file of files) {
  const html = await readFile(file, 'utf8');
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1, `H1 en ${file}`);
  const visible = html.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/g, '');
  assert(!visible.includes('undefined') && !visible.includes('[object Object]'), `Texto inválido en ${file}`);
  const schemas = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert(schemas.some((s) => s['@type'] === 'BreadcrumbList'), `Migas en ${file}`);
  for (const schema of schemas.filter((s) => s['@type'] === 'GroceryStore')) {
    shops.push(schema);
    assert(schema.name && schema.brand?.name && /^\d{5}$/.test(schema.address.postalCode), `Ficha inválida ${file}`);
    assert(Number.isFinite(schema.geo.latitude) && Number.isFinite(schema.geo.longitude), `Mapa inválido ${file}`);
    assert(!('telephone' in schema), `Teléfono en datos estructurados ${file}`);
    assert(html.includes('Nombre de la tienda'), `Falta nombre oficial ${file}`);
    assert(!html.includes('<span>Aparcamiento</span>') && !html.includes('<span>Listo para comer</span>'), `Servicio inventado ${file}`);
    for (const day of schema.openingHoursSpecification) {
      assert(day.validFrom === day.validThrough && /^\d{4}-\d{2}-\d{2}$/.test(day.validFrom), `Fecha inválida ${file}`);
    }
  }
  for (const [, url] of html.matchAll(/href="(\/supermercados\/[^"?#]*\/tiendas\/[^"?#]*)"/g)) targets.add(url);
}
assert(shops.length >= 1050, `Solo ${shops.length} fichas`);
assert.equal(new Set(shops.map((s) => s.url)).size, shops.length, 'URLs duplicadas');
assert(shops.some((s) => s.brand.name === 'Eroski City') && shops.some((s) => s.brand.name === 'Familia'), 'Faltan enseñas');
for (const url of targets) await access(path.join(dist, decodeURI(url), 'index.html'));
if (process.env.EROSKI_SNAPSHOT) {
  const source = JSON.parse(await readFile(process.env.EROSKI_SNAPSHOT, 'utf8'));
  assert.equal(shops.length, source.stores.length, 'Fichas y tiendas importadas no coinciden');
  const key = (cp, address, lat, lon) => JSON.stringify([cp, address, lat, lon]);
  const published = new Set(shops.map((s) => key(s.address.postalCode, s.address.streetAddress, s.geo.latitude, s.geo.longitude)));
  for (const s of source.stores) assert(published.has(key(s.postal_code, s.address, s.latitude, s.longitude)), `Falta tienda ${s.external_id}`);
}
console.log(`Eroski: ${files.length} páginas, ${shops.length} fichas y ${targets.size} enlaces de tiendas comprobados.`);
