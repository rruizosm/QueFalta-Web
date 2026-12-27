// Avisa a los buscadores de IndexNow (Bing, Yandex, Seznam, Naver…) de las URLs
// nuevas o cambiadas de quefalta.es. Google no usa IndexNow.
//
// Lee los sitemaps PUBLICADOS (sigue los sitemapindex), los compara con lo que
// ya se avisó (scripts/data/indexnow-state.json) y manda solo:
//   - las URLs que no estaban;
//   - las que traen un <lastmod> distinto del de la última vez.
// Las URLs sin <lastmod> solo se avisan la primera vez que aparecen.
// La primera ejecución no envía nada: registra lo que ya existe (lo pide Bing).
//
// Uso:
//   node scripts/indexnow.mjs                      # todos los sitemaps de robots.txt
//   node scripts/indexnow.mjs --sitemap <url> ...  # solo esos sitemaps
//   node scripts/indexnow.mjs --dry                # dice qué mandaría, sin mandar
//
// La clave es pública a propósito: el protocolo la verifica en
// https://quefalta.es/<clave>.txt (public/<clave>.txt).
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const SITE = 'https://quefalta.es';
const HOST = 'quefalta.es';
const KEY = 'bb232988bf34bd5e6c5d05b7cfe09fc9';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const BATCH = 10000; // máximo del protocolo por petición
const STATE = new URL('./data/indexnow-state.json', import.meta.url);

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const only = args.flatMap((a, i) => (args[i - 1] === '--sitemap' ? [a] : []));

async function get(url) {
  // ?indexnow=<hora>: salta la caché de Cloudflare (2 h en /noticias/) justo tras publicar.
  const fresh = `${url}${url.includes('?') ? '&' : '?'}indexnow=${Date.now()}`;
  const res = await fetch(fresh, { headers: { 'user-agent': 'quefalta-indexnow/1.0' } });
  if (!res.ok) throw new Error(`${res.status} al leer ${url}`);
  return res.text();
}

async function rootSitemaps() {
  const robots = await get(`${SITE}/robots.txt`);
  return [...robots.matchAll(/^Sitemap:\s*(\S+)/gim)].map((m) => m[1]);
}

// Devuelve Map loc → lastmod ('' si no trae).
async function readSitemap(url, out = new Map()) {
  const xml = await get(url);
  if (/<sitemapindex/i.test(xml)) {
    for (const [, loc] of xml.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>/g)) await readSitemap(loc.trim(), out);
    return out;
  }
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim().replaceAll('&amp;', '&');
    if (!loc || !loc.startsWith(`${SITE}/`)) continue;
    out.set(loc, block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() ?? '');
  }
  return out;
}

async function loadState() {
  try { return JSON.parse(await readFile(STATE, 'utf8')); } catch { return {}; }
}

async function submit(urlList) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
  });
  // 200 = recibido; 202 = recibido, clave pendiente de verificar.
  if (res.status !== 200 && res.status !== 202) {
    throw new Error(`IndexNow respondió ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  return res.status;
}

// Sin la clave publicada, IndexNow puede aceptar (202) y descartar después: no se
// manda nada ni se marca como avisado hasta que el deploy la sirva.
if (!dry) {
  const res = await fetch(`${SITE}/${KEY}.txt?indexnow=${Date.now()}`, { redirect: 'manual' });
  if (res.status !== 200 || (await res.text()).trim() !== KEY) {
    console.error(`La clave aún no está publicada en ${SITE}/${KEY}.txt (HTTP ${res.status}). No se envía nada.`);
    process.exit(1);
  }
}

const sitemaps = only.length ? only : await rootSitemaps();
const current = new Map();
for (const s of sitemaps) await readSitemap(s, current);

const state = await loadState();

// Primera ejecución (sin estado): Bing pide no enviar lo que ya existía antes de
// usar IndexNow. Se registra todo como punto de partida, sin enviar nada.
if (!Object.keys(state).length && !dry) {
  for (const [loc, lastmod] of current) state[loc] = lastmod;
  await mkdir(new URL('./data/', import.meta.url), { recursive: true });
  await writeFile(STATE, JSON.stringify(state));
  console.log(`Punto de partida: ${current.size} URLs registradas sin enviar. Desde ahora solo se avisan las nuevas o cambiadas.`);
  process.exit(0);
}

const changed = [...current].filter(([loc, lastmod]) => !(loc in state) || (lastmod && state[loc] !== lastmod)).map(([loc]) => loc);

console.log(`${current.size} URLs en ${sitemaps.length} sitemap(s); ${changed.length} nuevas o cambiadas.`);
if (dry) {
  console.log(changed.slice(0, 20).join('\n') + (changed.length > 20 ? `\n… y ${changed.length - 20} más` : ''));
  process.exit(0);
}

let sent = 0;
for (let i = 0; i < changed.length; i += BATCH) {
  const batch = changed.slice(i, i + BATCH);
  const status = await submit(batch);
  sent += batch.length;
  // Se guarda tras cada lote: si uno falla, el siguiente arranque reintenta solo lo que falta.
  for (const loc of batch) state[loc] = current.get(loc);
  await mkdir(new URL('./data/', import.meta.url), { recursive: true });
  await writeFile(STATE, JSON.stringify(state));
  console.log(`Lote de ${batch.length} enviado (HTTP ${status}).`);
}
console.log(`Hecho: ${sent} URLs avisadas a IndexNow.`);
