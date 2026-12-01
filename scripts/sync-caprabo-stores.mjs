#!/usr/bin/env node
// Run with DRY_RUN=1 first. All database writes are scoped to chain=caprabo.
import { writeFile } from 'node:fs/promises';
import { DATA_URL, CHAIN, addDays, parseListing, buildDirectory, assertDirectory } from './lib/caprabo-stores.mjs';

const dryRun = process.env.DRY_RUN === '1';
const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE;
const started = new Date().toISOString();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const days = Number(process.env.HORIZON_DAYS || 42);
const minStores = Number(process.env.MIN_STORES || 270);
if (!Number.isInteger(minStores) || minStores < 1) throw new Error('MIN_STORES inválido');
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
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}
const rest = (path, init = {}) => request(`${api}/rest/v1/${path}`, { ...init,
  headers: { apikey: secret, Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', ...init.headers } });

async function upsert(table, rows) {
  for (let i = 0; i < rows.length; i += 500) await rest(table, { method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 500)) });
}

async function main() {
  console.log(`[caprabo-stores] ${started}${dryRun ? ' DRY RUN' : ''}`);
  const listing = parseListing(await (await request(DATA_URL)).text());
  const directory = buildDirectory(listing, { today, syncedAt: started, days });
  let previousCount = 0;
  if (api && secret) {
    const res = await rest(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id&limit=1`, { headers: { Prefer: 'count=exact' } });
    previousCount = Number(res.headers.get('content-range')?.split('/')[1]);
    if (!Number.isFinite(previousCount)) throw new Error('No se pudo comprobar el recuento anterior');
  }
  assertDirectory(directory, { minStores, previousCount });
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify(directory));
  console.log(`[caprabo-stores] ${directory.stores.length} tiendas · ${directory.excluded} excluidas · ${directory.hours.length} horarios habituales · teléfonos: 0`);
  for (const issue of directory.issues) console.log(`[caprabo-stores] ${issue}`);
  if (dryRun) return;
  await upsert('stores', directory.stores);
  await upsert('store_hours', directory.hours);
  const before = encodeURIComponent(started);
  const monday = addDays(today, -(new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7);
  await rest(`store_hours?chain=eq.${CHAIN}&date=gte.${monday}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.${CHAIN}&date=lt.${addDays(today, -60)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.${CHAIN}&published=is.true&synced_at=lt.${before}`, {
    method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started, phone: null }) });
  const saved = await (await rest(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id,phone,name`)).json();
  const ids = new Set(directory.stores.map((s) => s.external_id));
  if (saved.length !== ids.size || saved.some((s) => !ids.has(s.external_id) || s.phone !== null || !/^CAPRABO\b/i.test(s.name))) throw new Error('Falló la verificación de tiendas guardadas');
  const count = await rest(`store_hours?chain=eq.${CHAIN}&synced_at=eq.${before}&select=external_id&limit=1`, { headers: { Prefer: 'count=exact' } });
  if (Number(count.headers.get('content-range')?.split('/')[1]) !== directory.hours.length) throw new Error('Falló la verificación de horarios guardados');
  console.log('[caprabo-stores] OK: tiendas y horarios verificados');
}
main().catch((error) => { console.error('[caprabo-stores] ERROR:', error.message); process.exitCode = 1; });
