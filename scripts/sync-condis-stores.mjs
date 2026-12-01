#!/usr/bin/env node
// DRY_RUN=1 reads official data and validates it; never writes to the database.
import { writeFile } from 'node:fs/promises';
import { SOURCE_URL, CHAIN, addDays, parseConfig, buildDirectory, assertDirectory } from './lib/condis-stores.mjs';

const dryRun = process.env.DRY_RUN === '1';
const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE;
const started = new Date().toISOString();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const days = Number(process.env.HORIZON_DAYS || 42);
const minStores = Number(process.env.MIN_STORES || 740);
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
async function all(path) {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const batch = await (await rest(`${path}&limit=1000&offset=${offset}`)).json();
    rows.push(...batch);
    if (batch.length < 1000) return rows;
  }
}
async function upsert(table, rows) {
  if (rows.some((r) => r.chain !== CHAIN)) throw new Error('Escritura fuera de Condis');
  for (let i = 0; i < rows.length; i += 500) await rest(table, { method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 500)) });
}
async function main() {
  console.log(`[condis-stores] ${started}${dryRun ? ' DRY RUN' : ''}`);
  const config = parseConfig(await (await request(SOURCE_URL)).text());
  const data = await (await request(config.src)).json();
  const directory = buildDirectory(data, config, { today, syncedAt: started, days });
  const previous = api && secret ? await all(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id&order=external_id`) : [];
  assertDirectory(directory, { minStores, previousCount: previous.length, previousIds: previous.map((s) => s.external_id) });
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify(directory));
  const reasons = Object.fromEntries([...new Set(directory.excluded.map((e) => e.reason))].map((reason) => [reason, directory.excluded.filter((e) => e.reason === reason).length]));
  console.log(`[condis-stores] ${directory.stores.length} tiendas · ${directory.hours.length} horarios habituales · exclusiones: ${JSON.stringify(reasons)}`);
  console.log(`[condis-stores] ${directory.issues.length} días de semana con texto ambiguo: quedan sin horario`);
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
  console.log('[condis-stores] OK: tiendas y horarios verificados');
}
main().catch((error) => { console.error('[condis-stores] ERROR:', error.message); process.exitCode = 1; });
