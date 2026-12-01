#!/usr/bin/env node
// Sincroniza el directorio de tiendas Froiz de España y sus horarios en
// `stores` / `store_hours`. No toca el catálogo.
//
// Env: SUPABASE_URL (o EXPO_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_ROLE
//      DRY_RUN=1, MIN_STORES=225, HORIZON_DAYS=42, KEEP_DAYS=60
//      OUTPUT_FILE=ruta guarda el directorio generado en JSON, para revisarlo
import { writeFile } from 'node:fs/promises';
import {
  CHAIN, STORES_URL, TYPES_URL, addDays, assertDirectory, buildDirectory,
} from './lib/froiz-stores.mjs';

const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE;
const dryRun = process.env.DRY_RUN === '1';
const minStores = Number(process.env.MIN_STORES || 225);
const horizon = Math.min(90, Math.max(14, Number(process.env.HORIZON_DAYS || 42)));
const keepDays = Math.max(7, Number(process.env.KEEP_DAYS || 60));
const started = new Date().toISOString();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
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
  for (let i = 0; i < rows.length; i += 500) {
    await rest(table, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(rows.slice(i, i + 500)) });
  }
}

const count = async (path) => {
  const response = await rest(`${path}&limit=1`, { headers: { Prefer: 'count=exact' } });
  const total = Number(response.headers.get('content-range')?.split('/')[1]);
  if (!Number.isFinite(total)) throw new Error('No se pudo contar las filas');
  return total;
};

async function main() {
  console.log(`[froiz-stores] inicio ${started}${dryRun ? ' (DRY RUN)' : ''}`);
  const rows = (await (await request(STORES_URL)).json())['hydra:member'];
  const types = (await (await request(TYPES_URL)).json()).types;
  if (!Array.isArray(rows) || !types || typeof types !== 'object') throw new Error('El localizador no cumple el formato esperado');

  const directory = buildDirectory(rows, types, { today, syncedAt: started, days: horizon });
  const { stores, hours } = directory;
  const dates = hours.map((row) => row.date).sort();
  console.log(`[froiz-stores] ${rows.length} registros · ${stores.length} tiendas de España · ${directory.abroad} fuera de España · ${directory.excluded} mayoristas · ${directory.rejected} rechazadas`);
  console.log(`[froiz-stores] ${hours.length} fechas de ${dates[0]} a ${dates.at(-1)} (${hours.filter((r) => r.status === 'closed').length} cerradas, ${hours.filter((r) => r.opens_2).length} partidas)`);
  for (const label of directory.corrected) console.log(`[froiz-stores] ubicacion corregida ${label}`);
  for (const label of directory.unlocated) console.log(`[froiz-stores] sin coordenadas ${label}`);
  for (const label of directory.unparsed) console.log(`[froiz-stores] horario ilegible ${label}`);
  for (const label of directory.untyped) console.log(`[froiz-stores] sin formato ${label}`);
  for (const issue of directory.issues) console.log(`[froiz-stores] incidencia ${issue}`);
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify(directory));

  const previousCount = api && secret ? await count(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id`) : 0;
  assertDirectory(directory, { today, minStores, previousCount });
  console.log(`[froiz-stores] comprobaciones superadas (${previousCount} tiendas publicadas antes)`);
  if (dryRun) return;

  await upsert('stores', stores);
  await upsert('store_hours', hours);
  const before = encodeURIComponent(started);
  const monday = dates[0] < today ? dates[0] : today;
  // Las filas antiguas solo se retiran después de guardar todas las nuevas.
  await rest(`store_hours?chain=eq.${CHAIN}&date=gte.${monday}&synced_at=lt.${before}`, { method: 'DELETE' });
  await rest(`store_hours?chain=eq.${CHAIN}&date=lt.${addDays(today, -keepDays)}`, { method: 'DELETE' });
  await rest(`stores?chain=eq.${CHAIN}&published=is.true&synced_at=lt.${before}`,
    { method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started }) });
  if (await count(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id`) !== stores.length) throw new Error('Falló la verificación de tiendas');
  if (await count(`store_hours?chain=eq.${CHAIN}&synced_at=eq.${before}&select=external_id`) !== hours.length) throw new Error('Falló la verificación de horarios');
  console.log('[froiz-stores] OK: tiendas y horarios verificados');
}

main().catch((error) => { console.error('[froiz-stores] ERROR', error.message); process.exitCode = 1; });
