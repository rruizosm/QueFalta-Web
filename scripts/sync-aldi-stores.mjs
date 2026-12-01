#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { API_URL, CHAIN, addDays, buildDirectory, assertDirectory } from './lib/aldi-stores.mjs';
const dry = process.env.DRY_RUN === '1';
const base = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE;
const started = new Date().toISOString();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const days = Number(process.env.HORIZON_DAYS || 42);
const minStores = Number(process.env.MIN_STORES || 500);
if (!Number.isInteger(minStores) || minStores < 1 || !Number.isInteger(days) || days < 14 || days > 60) throw new Error('opciones inválidas');
if (!dry && (!base || !key)) throw new Error('faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE');
if (process.env.INPUT_FILE && !dry) throw new Error('INPUT_FILE solo se permite en DRY_RUN');
async function request(url, init = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
      if (response.ok) return response;
      const error = new Error(`HTTP ${response.status}`);
      error.permanent = response.status !== 429 && response.status < 500;
      throw error;
    } catch (error) {
      if (error.permanent || attempt >= 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}
async function official(path) {
  const json = await (await request(`${API_URL}${path}`)).json();
  if (json.status !== 'SUCCESS' || !json.response) throw new Error('respuesta oficial inválida');
  return json.response;
}
const rest = (path, init = {}) => request(`${base}/rest/v1/${path}`, { ...init,
  headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...init.headers } });
async function count(table, filter = '') {
  const response = await rest(`${table}?chain=eq.${CHAIN}&${filter}select=external_id&limit=1`, { headers: { Prefer: 'count=exact' } });
  const total = Number(response.headers.get('content-range')?.split('/')[1]);
  if (!Number.isFinite(total)) throw new Error('recuento de base de datos inválido');
  return total;
}
async function upsert(table, rows) {
  for (let i = 0; i < rows.length; i += 500) await rest(table, { method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 500)) });
}
async function main() {
  console.log(`[aldi-stores] ${started}${dry ? ' DRY RUN' : ''}`);
  let detailed;
  if (process.env.INPUT_FILE) detailed = JSON.parse(await readFile(process.env.INPUT_FILE, 'utf8'));
  else {
    const listing = (await official('/all')).locations;
    if (!Array.isArray(listing) || listing.length < minStores || listing.some((s) => s.country !== 'ES')
      || new Set(listing.map((s) => s.id)).size !== listing.length) throw new Error('listado incompleto o inválido');
    detailed = new Array(listing.length);
    let cursor = 0;
    await Promise.all(Array.from({ length: 3 }, async () => {
      while (cursor < listing.length) {
        const index = cursor++, item = listing[index];
        if (!/^\d+$/.test(String(item.id))) throw new Error('ID oficial inválido');
        const row = await official(`/${item.id}/es`);
        if (row.id !== item.id || row.identifier !== item.identifier || row.country !== 'ES') throw new Error(`ficha ${item.id} inconsistente`);
        detailed[index] = row;
        if ((index + 1) % 100 === 0) console.log(`[aldi-stores] fichas ${index + 1}/${listing.length}`);
      }
    }));
  }
  const directory = buildDirectory(detailed, { today, syncedAt: started, days });
  const previousCount = base && key ? await count('stores', 'published=is.true&') : 0;
  assertDirectory(directory, { minStores, previousCount });
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify(directory));
  console.log(`[aldi-stores] ${directory.stores.length} tiendas; ${directory.hours.length} fechas; ${directory.missingHours.length} sin calendario: ${directory.missingHours.join(', ')}`);
  if (dry) return;
  await upsert('stores', directory.stores);
  await upsert('store_hours', directory.hours);
  // Clean only after both validated sets were written. A partial failure is
  // recoverable by rerunning; every mutation is limited to chain=aldi.
  const before = encodeURIComponent(started);
  const monday = addDays(today, -(new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7);
  await rest(`store_hours?chain=eq.${CHAIN}&date=gte.${monday}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.${CHAIN}&date=lt.${addDays(today, -60)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.${CHAIN}&published=is.true&synced_at=lt.${before}`, {
    method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started }) });
  const stores = await count('stores', 'published=is.true&');
  const hours = await count('store_hours', `synced_at=eq.${before}&`);
  if (stores !== directory.stores.length || hours !== directory.hours.length) throw new Error('falló la verificación posterior');
  console.log('[aldi-stores] OK: carga verificada');
}
main().catch((error) => { console.error('[aldi-stores] ERROR:', error.message); process.exitCode = 1; });
