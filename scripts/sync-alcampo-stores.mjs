#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { CHAIN, SOURCE, fetchDirectory, sanitizeFeature, buildDirectory, assertDirectory, addDays } from './lib/alcampo-stores.mjs';
const started = new Date().toISOString();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const dryRun = process.env.DRY_RUN === '1';
const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE;
const minStores = Number(process.env.MIN_STORES || 450);
if (!Number.isInteger(minStores) || minStores < 1) throw new Error('MIN_STORES inválido');
if (!dryRun && (!api || !secret)) throw new Error('Faltan credenciales de Supabase');
async function request(url, init = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
      if (response.ok) return response;
      const error = new Error(`HTTP ${response.status}: ${new URL(url).pathname}`);
      error.permanent = response.status < 500 && response.status !== 429;
      throw error;
    } catch (error) {
      if (attempt >= 2 || error.permanent) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
}
const rest = (path, init = {}) => request(`${api}/rest/v1/${path}`, { ...init,
  headers: { apikey: secret, Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', ...init.headers } });
async function upsert(table, rows) {
  for (let i = 0; i < rows.length; i += 400) await rest(table, { method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 400)) });
}
async function main() {
  console.log(`[alcampo-stores] ${started}${dryRun ? ' DRY RUN' : ''}`);
  let raw;
  if (process.env.INPUT_FILE) {
    const snapshot = JSON.parse(await readFile(process.env.INPUT_FILE, 'utf8'));
    if (snapshot.date !== today || snapshot.source !== SOURCE) throw new Error('Snapshot de otra fecha o fuente');
    raw = snapshot.rows.map(sanitizeFeature);
  } else raw = await fetchDirectory(request);
  if (process.env.SNAPSHOT_FILE) await writeFile(process.env.SNAPSHOT_FILE, JSON.stringify({ source: SOURCE, date: today, rows: raw }));
  const directory = buildDirectory(raw, { today, syncedAt: started, days: Number(process.env.HORIZON_DAYS || 42) });
  let previousIds = [];
  if (api && secret) {
    const response = await rest(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id&limit=10000`, { headers: { Prefer: 'count=exact' } });
    previousIds = (await response.json()).map((s) => s.external_id);
    if (Number(response.headers.get('content-range')?.split('/')[1]) !== previousIds.length) throw new Error('No se pudo comprobar el directorio anterior completo');
  }
  assertDirectory(directory, { minStores, previousIds });
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify(directory));
  const excluded = Object.fromEntries([...new Set(directory.excluded.map((x) => x.reason))].map((reason) => [reason, directory.excluded.filter((x) => x.reason === reason).length]));
  console.log(`[alcampo-stores] ${raw.length} registros · ${directory.stores.length} tiendas · ${directory.hours.length} fechas · ${directory.issues.length} sin horarios · teléfonos: 0`);
  console.log(`[alcampo-stores] exclusiones: ${JSON.stringify(excluded)}`);
  if (dryRun) return;
  await upsert('stores', directory.stores);
  await upsert('store_hours', directory.hours);
  const before = encodeURIComponent(started);
  const monday = addDays(today, -(new Date(`${today}T12:00Z`).getUTCDay() + 6) % 7);
  // Only remove stale future rows once every new page and row has been saved.
  await rest(`store_hours?chain=eq.${CHAIN}&date=gte.${monday}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.${CHAIN}&date=lt.${addDays(today, -60)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.${CHAIN}&published=is.true&synced_at=lt.${before}`, { method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started, phone: null }) });
  const saved = await (await rest(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id,phone,country,source_date&limit=10000`)).json();
  const ids = new Set(directory.stores.map((s) => s.external_id));
  if (saved.length !== ids.size || saved.some((s) => !ids.has(s.external_id) || s.phone !== null || s.country !== 'ES' || s.source_date !== today)) throw new Error('Falló la verificación de tiendas');
  const count = await rest(`store_hours?chain=eq.${CHAIN}&synced_at=eq.${before}&select=external_id&limit=1`, { headers: { Prefer: 'count=exact' } });
  if (Number(count.headers.get('content-range')?.split('/')[1]) !== directory.hours.length) throw new Error('Falló la verificación de horarios');
  console.log('[alcampo-stores] OK: tiendas y horarios verificados');
}
main().catch((error) => { console.error('[alcampo-stores]', error.message); process.exitCode = 1; });
