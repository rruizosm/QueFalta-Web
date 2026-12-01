#!/usr/bin/env node
// Env: DRY_RUN=1, OUTPUT_FILE, CONCURRENCY=3, MIN_STORES=1050.
// SUPABASE_URL (o EXPO_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_ROLE.
import { writeFile } from 'node:fs/promises';
import { SOURCE, decode, provinceLinks, parseProvince, buildDirectory, assertDirectory, addDays } from './lib/eroski-stores.mjs';

const dry = process.env.DRY_RUN === '1';
const started = new Date().toISOString();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE;
const concurrency = Math.max(1, Math.min(4, Number(process.env.CONCURRENCY || 3)));
const sleep = (n) => new Promise((r) => setTimeout(r, n));

async function download(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: SOURCE }, signal: AbortSignal.timeout(30000) });
      if (!response.ok) {
        const error = new Error(`${url}: HTTP ${response.status}`);
        error.permanent = response.status >= 400 && response.status < 500 && response.status !== 429;
        throw error;
      }
      return await response.text();
    } catch (error) {
      if (attempt >= 2 || error.permanent) throw error;
      await sleep(1000 * 2 ** attempt);
    }
  }
}

async function mapLimit(list, fn) {
  let next = 0;
  const result = new Array(list.length);
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < list.length) {
      const i = next++;
      result[i] = await fn(list[i]);
      await sleep(100);
    }
  }));
  return result;
}

async function rest(path, { headers = {}, ...init } = {}) {
  const response = await fetch(`${api}/rest/v1/${path}`, { ...init, headers: {
    apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...headers,
  }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Supabase ${path.split('?')[0]}: HTTP ${response.status} ${(await response.text()).slice(0, 250)}`);
  return response;
}

async function upsert(table, rows) {
  for (let i = 0; i < rows.length; i += 500) {
    await rest(table, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 500)) });
  }
}

async function main() {
  if (!dry && (!api || !key)) throw new Error('Faltan credenciales de Supabase');
  console.log(`[eroski-stores] ${started}${dry ? ' DRY RUN' : ''}`);
  const links = provinceLinks(await download(SOURCE));
  if (links.length < 40) throw new Error(`Solo ${links.length} páginas provinciales`);
  const rows = new Map();
  for (const group of await mapLimit(links, async (url) => parseProvince(await download(url)))) {
    for (const row of group) {
      const id = String(row.id), old = rows.get(id);
      if (old && JSON.stringify(old) !== JSON.stringify(row)) throw new Error(`ID con datos contradictorios: ${id}`);
      rows.set(id, row);
    }
  }
  // Contraste independiente: todos los establecimientos del sitemap oficial
  // deben figurar en las páginas provinciales antes de retirar ninguna tienda.
  const index = await download('https://www.eroski.es/sitemap_index.xml');
  const maps = [...index.matchAll(/<loc>(https:\/\/www\.eroski\.es\/wpsl_stores-sitemap\d*\.xml)<\/loc>/g)].map((m) => m[1]);
  if (!maps.length) throw new Error('Sin sitemaps de tiendas');
  const expected = (await mapLimit(maps, download)).flatMap((s) => [...s.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => decode(m[1])));
  const actual = new Set([...rows.values()].map((r) => r.permalink));
  const missing = expected.filter((url) => !actual.has(url));
  if (missing.length || expected.length < 1100) throw new Error(`Cobertura del sitemap incompleta: ${missing.length} ausentes / ${expected.length}`);
  const dir = buildDirectory([...rows.values()], { today, syncedAt: started });
  let previous = [];
  if (api && key) {
    for (let offset = 0; ; offset += 1000) {
      const page = await (await rest(`stores?chain=eq.eroski&published=is.true&select=external_id&order=external_id&limit=1000&offset=${offset}`)).json();
      previous.push(...page);
      if (page.length < 1000) break;
    }
  }
  assertDirectory(dir, { minStores: Number(process.env.MIN_STORES || 1050), previousCount: previous.length });
  const formats = Object.fromEntries([...new Set(dir.stores.map((s) => s.format))].map((f) => [f, dir.stores.filter((s) => s.format === f).length]));
  console.log(JSON.stringify({ provinces: links.length, sourceStores: rows.size, sitemapStores: expected.length, stores: dir.stores.length,
    excluded: dir.excluded.length, hours: dir.hours.length, horizon: dir.horizon, formats, issues: dir.issues.length }));
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify({ ...dir, fetchedAt: started }));
  if (dry) return console.log('[eroski-stores] validación correcta, sin escrituras');
  await upsert('stores', dir.stores);
  await upsert('store_hours', dir.hours);
  // Solo se retiran datos de Eroski después de completar ambos upserts.
  const before = encodeURIComponent(started);
  await rest(`store_hours?chain=eq.eroski&date=gte.${addDays(today, -6)}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.eroski&date=lt.${addDays(today, -60)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.eroski&published=is.true&synced_at=lt.${before}`, { method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started }) });
  console.log('[eroski-stores] importación completada');
}

main().catch((error) => { console.error(`[eroski-stores] ERROR ${error.message}`); process.exitCode = 1; });
