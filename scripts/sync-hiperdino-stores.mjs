#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { SOURCE, CHAIN, listing, detail, buildDirectory, assertDirectory, addDays } from './lib/hiperdino-stores.mjs';
const started = new Date().toISOString();
const today = process.env.SOURCE_DATE || new Intl.DateTimeFormat('en-CA', { timeZone: 'Atlantic/Canary' }).format(new Date());
const dryRun = process.env.DRY_RUN === '1';
const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE;
const minStores = Number(process.env.MIN_STORES || 280);
if (!Number.isInteger(minStores) || minStores < 1) throw new Error('MIN_STORES inválido');
if (!dryRun && (!api || !secret)) throw new Error('Faltan credenciales de Supabase');
async function request(url, init = {}) {
  for (let i = 0; ; i++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
      if (response.ok) return response;
      const error = new Error(`HTTP ${response.status}: ${new URL(url).pathname}`);
      error.permanent = response.status !== 429 && response.status < 500;
      throw error;
    } catch (error) {
      if (i >= 2 || error.permanent) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
async function parallel(items, fn) {
  let index = 0;
  const result = new Array(items.length);
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (index < items.length) { const i = index++; result[i] = await fn(items[i]); }
  }));
  return result;
}
const rest = (path, init = {}) => request(`${api}/rest/v1/${path}`, { ...init,
  headers: { apikey: secret, Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', ...init.headers } });
async function upsert(table, rows) {
  for (let i = 0; i < rows.length; i += 400) await rest(table, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 400)) });
}
async function main() {
  console.log(`[hiperdino-stores] ${started}${dryRun ? ' DRY RUN' : ''}`);
  let raw;
  if (process.env.INPUT_FILE) {
    const snapshot = JSON.parse(await readFile(process.env.INPUT_FILE, 'utf8'));
    if (snapshot.date !== today || snapshot.source !== SOURCE) throw new Error('Snapshot de otra fecha o fuente');
    raw = snapshot.rows;
  } else {
    const first = listing(await (await request(`${SOURCE}index/result/`)).text());
    const lists = await parallel(Array.from({ length: first.pages - 1 }, (_, i) => i + 2), async (p) => listing(await (await request(`${SOURCE}index/result/?p=${p}`)).text()));
    const ids = [first, ...lists].flatMap((p) => p.ids);
    if (new Set(ids).size !== ids.length) throw new Error('Paginación duplicada');
    console.log(`[hiperdino-stores] ${ids.length} fichas en ${first.pages} páginas`);
    raw = await parallel(ids, async (id) => detail(await (await request(`${SOURCE}index/detail/id/${id}/`)).text(), id));
    if (process.env.SNAPSHOT_FILE) await writeFile(process.env.SNAPSHOT_FILE, JSON.stringify({ source: SOURCE, date: today, rows: raw }));
  }
  const dir = buildDirectory(raw, { today, syncedAt: started, days: Number(process.env.HORIZON_DAYS || 42) });
  let previousCount = 0;
  if (api && secret) {
    const previous = await rest(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id&limit=1`, { headers: { Prefer: 'count=exact' } });
    previousCount = Number(previous.headers.get('content-range')?.split('/')[1]);
    if (!Number.isFinite(previousCount)) throw new Error('No se pudo comprobar el recuento anterior');
  }
  assertDirectory(dir, { minStores, previousCount });
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify(dir));
  console.log(`[hiperdino-stores] ${dir.stores.length} tiendas ES, ${dir.hours.length} horarios, ${dir.excluded.length} excluidas, ${dir.stores.filter((s) => s.latitude === null).length} sin coordenadas`);
  for (const issue of dir.issues) console.log(`[hiperdino-stores] ${issue}`);
  if (dryRun) return;
  await upsert('stores', dir.stores);
  await upsert('store_hours', dir.hours);
  const before = encodeURIComponent(started);
  const monday = addDays(today, -(new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7);
  await rest(`store_hours?chain=eq.${CHAIN}&date=gte.${monday}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.${CHAIN}&date=lt.${addDays(today, -60)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.${CHAIN}&published=is.true&synced_at=lt.${before}`, { method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started }) });
  const saved = await (await rest(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id,country`)).json();
  const ids = new Set(dir.stores.map((s) => s.external_id));
  if (saved.length !== ids.size || saved.some((s) => !ids.has(s.external_id) || s.country !== 'ES')) throw new Error('Falló la verificación de tiendas');
  const count = await rest(`store_hours?chain=eq.${CHAIN}&synced_at=eq.${before}&select=external_id&limit=1`, { headers: { Prefer: 'count=exact' } });
  if (Number(count.headers.get('content-range')?.split('/')[1]) !== dir.hours.length) throw new Error('Falló la verificación de horarios');
  console.log('[hiperdino-stores] OK: tiendas y horarios verificados');
}
main().catch((error) => { console.error('[hiperdino-stores]', error.message); process.exitCode = 1; });
