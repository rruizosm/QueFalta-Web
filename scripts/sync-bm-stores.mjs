#!/usr/bin/env node
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { CHAIN, SOURCE, shopURL, listing, detail, buildDirectory, assertDirectory, addDays } from './lib/bm-stores.mjs';
const dryRun = process.env.DRY_RUN === '1';
const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE;
const started = new Date().toISOString();
const madridDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const today = madridDate();
const minStores = Number(process.env.MIN_STORES || 340);
if (!Number.isInteger(minStores) || minStores < 1) throw new Error('MIN_STORES inválido');
if (!dryRun && (!api || !secret)) throw new Error('Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE');
async function request(url, init = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
      if (response.ok) return response;
      const error = new Error(`HTTP ${response.status} en ${new URL(url).pathname}`);
      error.permanent = response.status !== 429 && response.status < 500;
      throw error;
    } catch (error) {
      if (error.permanent || attempt >= 2) throw error;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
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
  if (rows.some((r) => r.chain !== CHAIN)) throw new Error('Escritura fuera de BM');
  for (let i = 0; i < rows.length; i += 500) await rest(table, { method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 500)) });
}
async function main() {
  console.log(`[bm-stores] ${started}${dryRun ? ' DRY RUN' : ''}`);
  const ids = listing(await (await request(SOURCE)).text());
  const raw = [];
  await mkdir('outputs/bm', { recursive: true });
  let cursor = 0;
  // Cache only parsed public fields, without telephone numbers or credentials.
  let cache = { date: today, details: {} };
  try { const saved = JSON.parse(await readFile('outputs/bm/source.json', 'utf8')); if (saved.date === today && Date.parse(saved.capturedAt) > Date.now() - 600000) cache = saved; } catch { /* no recent cache */ }
  async function worker() {
    while (cursor < ids.length) {
      const id = ids[cursor++];
      const row = cache.details[id] ?? detail(await (await request(shopURL(id))).text(), id);
      cache.details[id] = row;
      raw.push(row);
    }
  }
  const results = await Promise.allSettled(Array.from({ length: 4 }, worker));
  if (today !== madridDate()) throw new Error('Cambió el día durante la descarga; repetir');
  cache.capturedAt = new Date().toISOString();
  await writeFile('outputs/bm/source.json', JSON.stringify(cache));
  const failure = results.find((r) => r.status === 'rejected');
  if (failure) throw failure.reason;
  const dir = buildDirectory(raw.sort((a, b) => a.id.localeCompare(b.id)), { today, syncedAt: started });
  const previous = api && secret ? await all('stores?chain=eq.bm&published=is.true&select=external_id') : [];
  assertDirectory(dir, { minStores, previousCount: previous.length });
  await writeFile('outputs/bm/directory.json', JSON.stringify(dir));
  console.log(`[bm-stores] ${dir.stores.length} tiendas · ${dir.hours.length} horarios · teléfonos: 0`);
  for (const issue of dir.issues) console.log(`[bm-stores] ${issue}`);
  if (dryRun) return;
  // Complete download/validation precedes all mutations. Every write is BM-only.
  await upsert('stores', dir.stores);
  await upsert('store_hours', dir.hours);
  const before = encodeURIComponent(started);
  // Do not retain a previous day's predictions when the latest source is blank.
  await rest(`store_hours?chain=eq.bm&date=gte.${today}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.bm&date=lt.${addDays(today, -60)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.bm&published=is.true&synced_at=lt.${before}`, { method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started, phone: null }) });
  const saved = await all('stores?chain=eq.bm&published=is.true&select=external_id,phone');
  const expected = new Set(dir.stores.map((s) => s.external_id));
  if (saved.length !== expected.size || saved.some((s) => !expected.has(s.external_id) || s.phone !== null)) throw new Error('Falló la verificación de tiendas');
  const hours = await all(`store_hours?chain=eq.bm&date=gte.${today}&select=external_id,date,status,opens,closes,opens_2,closes_2,special_code`);
  const byKey = new Map(hours.map((h) => [`${h.external_id}|${h.date}`, h]));
  if (hours.length !== dir.hours.length || dir.hours.some((h) => {
    const actual = byKey.get(`${h.external_id}|${h.date}`);
    return !actual || ['status', 'special_code'].some((k) => actual[k] !== h[k]) || ['opens', 'closes', 'opens_2', 'closes_2'].some((k) => (actual[k]?.slice(0, 5) ?? null) !== h[k]);
  })) throw new Error('Falló la verificación de horarios');
  console.log('[bm-stores] OK: tiendas y horarios verificados');
}
main().catch((error) => { console.error('[bm-stores] ERROR:', error.message); process.exitCode = 1; });
