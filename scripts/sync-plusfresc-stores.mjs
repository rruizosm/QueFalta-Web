#!/usr/bin/env node
// DRY_RUN=1 reads official data and validates it; never writes to the database.
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { CHAIN, addDays, API_URL, buildDirectory, assertDirectory } from './lib/plusfresc-stores.mjs';

const dryRun = process.env.DRY_RUN === '1';
const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE;
const started = new Date().toISOString();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const days = Number(process.env.HORIZON_DAYS || 42);
const minStores = Number(process.env.MIN_STORES || 90);
if (!Number.isInteger(minStores) || minStores < 1) throw new Error('MIN_STORES inválido');
if (!dryRun && (!api || !secret)) throw new Error('Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE');

async function request(url, init = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
      if (response.ok) return response;
      const error = new Error(`HTTP ${response.status}`);
      if (response.status !== 429 && response.status < 500) error.permanent = true;
      throw error;
    } catch (error) {
      if (error.permanent || attempt >= 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}
async function json(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (attempt >= 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}
const rest = (path, init = {}) => request(`${api}/rest/v1/${path}`, { ...init,
  headers: { apikey: secret, Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', ...init.headers } });
async function all(path) {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const batch = await (await rest(`${path}&limit=1000&offset=${offset}`)).json();
    rows.push(...batch);
    if (batch.length < 1000) return rows;
  }
}
async function upsert(table, rows) {
  if (rows.some((r) => r.chain !== CHAIN)) throw new Error('Escritura fuera de Plusfresc');
  for (let i = 0; i < rows.length; i += 500) await rest(table, { method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 500)) });
}
async function main() {
  console.log(`[plusfresc-stores] ${started}${dryRun ? ' DRY RUN' : ''}`);
  // Cache each successful same-day detail, so a transient failure is resumable.
  // Fetched public fields only; no credentials or occupancy statistics are saved.
  const cacheDir = 'outputs/plusfresc';
  await mkdir(cacheDir, { recursive: true });
  const listing = await json(`${API_URL}shops`);
  if (!Array.isArray(listing.shops) || listing.total_shops !== listing.shops.length) throw new Error('Listado incompleto');
  let cache = { date: today, details: {} };
  try { const saved = JSON.parse(await readFile(`${cacheDir}/source.json`, 'utf8')); if (saved.date === today) cache = saved; } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const details = cache.details;
  const failures = [];
  // Bounded concurrency; serialize cache writes so interrupted runs are resumable.
  let cursor = 0, saveQueue = Promise.resolve();
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (cursor < listing.shops.length) {
     const shop = listing.shops[cursor++];
     if (!/^[A-Z0-9]+$/.test(shop.shop_id)) throw new Error('ID inválido');
     if (details[shop.shop_id]) continue;
     try {
       const { shop_load, mail, ...detail } = await json(`${API_URL}shop-details/${shop.shop_id}`);
       details[shop.shop_id] = detail;
       const snapshot = JSON.stringify({ date: today, shops: listing.shops, details });
       saveQueue = saveQueue.then(async () => {
         await writeFile(`${cacheDir}/source.tmp.json`, snapshot);
         await rename(`${cacheDir}/source.tmp.json`, `${cacheDir}/source.json`);
       });
       await saveQueue;
       console.log(`[plusfresc-stores] ficha ${shop.shop_id}: OK (${Object.keys(details).length}/${listing.shops.length})`);
     } catch (error) { failures.push(shop.shop_id); console.error(`[plusfresc-stores] ficha ${shop.shop_id}: ${error.message}`); }
    }
  }));
  if (failures.length) throw new Error(`Fichas pendientes: ${failures.join(', ')}. Repetir para reanudar sin publicar una carga parcial.`);
  const directory = buildDirectory(listing.shops, details, { today, syncedAt: started, days });
  const previous = api && secret ? await all(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id&order=external_id`) : [];
  assertDirectory(directory, { minStores, previousIds: previous.map((s) => s.external_id) });
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify(directory));
  console.log(`[plusfresc-stores] ${directory.stores.length} tiendas · ${directory.hours.length} horarios explícitos · ${directory.issues.length} avisos`);
  if (dryRun) return;
  await upsert('stores', directory.stores);
  await upsert('store_hours', directory.hours);
  const before = encodeURIComponent(started);
  const monday = addDays(today, -(new Date(`${today}T12:00Z`).getUTCDay() + 6) % 7);
  // Cleanup only after every batch was accepted; re-running repairs interruption.
  await rest(`store_hours?chain=eq.${CHAIN}&date=gte.${monday}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.${CHAIN}&date=lt.${addDays(today, -60)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.${CHAIN}&published=is.true&synced_at=lt.${before}`, {
    method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started }) });
  const saved = await all(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id,source_date&order=external_id`);
  const ids = new Set(directory.stores.map((s) => s.external_id));
  if (saved.length !== ids.size || saved.some((s) => !ids.has(s.external_id) || s.source_date !== today)) throw new Error('Falló la verificación de tiendas guardadas');
  const count = await rest(`store_hours?chain=eq.${CHAIN}&synced_at=eq.${before}&select=external_id&limit=1`, { headers: { Prefer: 'count=exact' } });
  if (Number(count.headers.get('content-range')?.split('/')[1]) !== directory.hours.length) throw new Error('Falló la verificación de horarios guardados');
  console.log('[plusfresc-stores] OK: tiendas y horarios verificados');
}
main().catch((error) => { console.error('[plusfresc-stores] ERROR:', error.message); process.exitCode = 1; });
