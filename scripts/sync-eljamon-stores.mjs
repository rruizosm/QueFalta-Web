#!/usr/bin/env node
// Read-only by default. Publishing requires DRY_RUN=0 and service credentials.
import { mkdir, writeFile } from 'node:fs/promises';
import { CHAIN, API_URL, addDays, parseResponse, buildDirectory, assertDirectory } from './lib/eljamon-stores.mjs';

const dryRun = process.env.DRY_RUN !== '0';
const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE;
const started = new Date().toISOString();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const days = Number(process.env.HORIZON_DAYS || 42);
const minStores = Number(process.env.MIN_STORES || 340);
if (!Number.isInteger(minStores) || minStores < 340) throw new Error('MIN_STORES no puede ser inferior a 340');
if (!dryRun && (!api || !secret)) throw new Error('Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE');

async function request(url, init = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
      if (response.ok) return response;
      const error = new Error(`HTTP ${response.status}`);
      if (response.status !== 429 && response.status < 500) error.permanent = true;
      throw error;
    } catch (error) {
      if (error.permanent || attempt >= 2) throw error;
      await new Promise((done) => setTimeout(done, 1000 * 2 ** attempt));
    }
  }
}
const rest = (path, init = {}) => request(`${api}/rest/v1/${path}`, { ...init,
  headers: { apikey: secret, Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', ...init.headers } });
async function all(path) {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const batch = await (await rest(`${path}&limit=1000&offset=${offset}`)).json();
    if (!Array.isArray(batch)) throw new Error('Respuesta de base de datos inválida');
    rows.push(...batch);
    if (batch.length < 1000) return rows;
  }
}
async function source(category = '', radius = '1000') {
  const body = new URLSearchParams({ action: 'make_search_request', store_locatore_search_input: 'Lepe, Huelva, Spain',
    store_locatore_search_lat: '37.254', store_locatore_search_lng: '-7.204', store_locatore_search_radius: radius,
    store_locator_category: category, lat: '37.254', lng: '-7.204' });
  return parseResponse(await (await request(API_URL, { method: 'POST', body })).text());
}
async function upsert(table, rows) {
  if (!['stores', 'store_hours'].includes(table) || rows.some((s) => s.chain !== CHAIN)) throw new Error('Escritura fuera del directorio El Jamón');
  for (let i = 0; i < rows.length; i += 500) await rest(table, { method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 500)) });
}

async function main() {
  console.log(`[eljamon-stores] ${started}${dryRun ? ' DRY RUN' : ''}`);
  // The El Jamón category is incomplete. Fetch the full public map, and use
  // the Maxico category only to exclude that banner even if its label differs.
  const listing = await source();
  const maxico = await source('4');
  const control = await source('', '500');
  if (listing.length !== control.length || listing.some((s) => !control.some((c) => c.id === s.id))) throw new Error('El Jamón: resultados distintos entre radios; revisar cobertura');
  const previous = api && secret ? await all(`stores?chain=eq.${CHAIN}&select=external_id,published&order=external_id`) : [];
  const directory = buildDirectory(listing, maxico, { today, syncedAt: started, days, previous });
  assertDirectory(directory, { minStores });
  await mkdir('outputs/eljamon', { recursive: true });
  await writeFile('outputs/eljamon/source.json', JSON.stringify({ date: today, listing, maxico }));
  await writeFile(process.env.OUTPUT_FILE || 'outputs/eljamon/directory.json', JSON.stringify(directory));
  console.log(`[eljamon-stores] ${directory.stores.length} tiendas · ${directory.hours.length} horarios · ${directory.excluded.length} exclusiones · ${directory.issues.length} avisos`);
  console.log(`[eljamon-stores] exclusiones: ${JSON.stringify(Object.fromEntries([...new Set(directory.excluded.map((s) => s.reason))].map((reason) => [reason, directory.excluded.filter((s) => s.reason === reason).length])))}`);
  if (dryRun) return;
  await upsert('stores', directory.stores);
  await upsert('store_hours', directory.hours);
  const before = encodeURIComponent(started);
  // Only our chain and future rows. Never replace the historical week with a
  // newly fetched seasonal schedule. Cleanup starts after all upserts succeed.
  await rest(`store_hours?chain=eq.${CHAIN}&date=gte.${today}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.${CHAIN}&date=lt.${addDays(today, -60)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.${CHAIN}&published=is.true&synced_at=lt.${before}`, {
    method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started }) });
  const saved = await all(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id,source_date&order=external_id`);
  const ids = new Set(directory.stores.map((s) => s.external_id));
  if (saved.length !== ids.size || saved.some((s) => !ids.has(s.external_id) || s.source_date !== today)) throw new Error('Falló la verificación de tiendas guardadas');
  const count = await rest(`store_hours?chain=eq.${CHAIN}&synced_at=eq.${before}&select=external_id&limit=1`, { headers: { Prefer: 'count=exact' } });
  if (Number(count.headers.get('content-range')?.split('/')[1]) !== directory.hours.length) throw new Error('Falló la verificación de horarios guardados');
  console.log('[eljamon-stores] OK: tiendas y horarios verificados');
}
main().catch((error) => { console.error('[eljamon-stores] ERROR:', error.message); process.exitCode = 1; });
