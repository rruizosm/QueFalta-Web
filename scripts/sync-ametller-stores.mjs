#!/usr/bin/env node
// Same stores/store_hours pipeline as the other chains. DRY_RUN=1 never writes.
import { writeFile } from 'node:fs/promises';
import { API_URL, CHAIN, addDays, isSpanishShop, buildDirectory, assertDirectory } from './lib/ametller-stores.mjs';
const DRY_RUN = process.env.DRY_RUN === '1';
const URL = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE;
const started = new Date().toISOString();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const days = Number(process.env.HORIZON_DAYS || 42);
const minStores = Number(process.env.MIN_STORES || 140);
if (!Number.isInteger(days) || days < 14 || days > 60 || !Number.isInteger(minStores) || minStores < 1) throw new Error('opciones inválidas');
if (!DRY_RUN && (!URL || !KEY)) throw new Error('faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE');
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
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}
async function official(path) {
  const json = await (await request(`${API_URL}${path}`)).json();
  if (json.status?.toLowerCase() !== 'success' || !json.response) throw new Error('respuesta oficial inválida');
  return json.response;
}
const rest = (path, init = {}) => request(`${URL}/rest/v1/${path}`, { ...init,
  headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', ...init.headers } });
async function upsert(table, rows) {
  for (let i = 0; i < rows.length; i += 500) await rest(table, { method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 500)) });
}
async function main() {
  console.log(`[ametller-stores] ${started}${DRY_RUN ? ' DRY RUN' : ''}`);
  const listing = (await official('/all')).locations;
  if (!Array.isArray(listing)) throw new Error('lista de tiendas inválida');
  const candidates = listing.filter(isSpanishShop), detailed = new Array(candidates.length);
  if (new Set(candidates.map((s) => s.id)).size !== candidates.length) throw new Error('IDs repetidos en el listado');
  let cursor = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (cursor < candidates.length) {
      const index = cursor++, id = candidates[index].id;
      if (!/^\d+$/.test(String(id))) throw new Error('ID oficial inválido');
      const location = (await official(`/${id}`)).location;
      if (!location || String(location.id) !== String(id) || !isSpanishShop(location)) throw new Error(`ficha ${id} inconsistente`);
      detailed[index] = location;
    }
  }));
  const directory = buildDirectory(detailed, { today, syncedAt: started, days });
  let previousCount = 0;
  if (URL && KEY) {
    const response = await rest(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id&limit=1`, { headers: { Prefer: 'count=exact' } });
    previousCount = Number(response.headers.get('content-range')?.split('/')[1]);
    if (!Number.isFinite(previousCount)) throw new Error('no se pudo leer el recuento anterior');
  }
  assertDirectory(directory, { minStores, previousCount });
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify(directory));
  const dates = directory.hours.map((h) => h.date).sort();
  console.log(`[ametller-stores] ${directory.stores.length} tiendas · ${listing.length - candidates.length} ubicaciones excluidas · ${directory.hours.length} fechas (${dates[0]} a ${dates.at(-1)}) · teléfonos: 0`);
  if (DRY_RUN) return;
  await upsert('stores', directory.stores);
  await upsert('store_hours', directory.hours);
  const before = encodeURIComponent(started);
  await rest(`store_hours?chain=eq.${CHAIN}&date=gte.${today}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.${CHAIN}&date=lt.${addDays(today, -60)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.${CHAIN}&published=is.true&synced_at=lt.${before}`, {
    method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started, phone: null }) });
  const saved = await (await rest(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id,phone`)).json();
  if (saved.length !== directory.stores.filter((s) => s.published).length || saved.some((s) => s.phone !== null)) throw new Error('falló la verificación posterior');
  console.log('[ametller-stores] OK: carga verificada');
}
main().catch((error) => { console.error('[ametller-stores] ERROR:', error.message); process.exitCode = 1; });
