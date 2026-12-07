#!/usr/bin/env node
// Sincroniza el directorio de tiendas Hiperber en `stores`. Hiperber no publica
// horarios: no escribe en `store_hours`. No toca el catálogo.
//
// Env: SUPABASE_URL (o EXPO_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_ROLE
//      DRY_RUN=1, MIN_STORES=65
//      OUTPUT_FILE=ruta guarda el directorio generado en JSON, para revisarlo
import { writeFile } from 'node:fs/promises';
import { CHAIN, STORES_URL, assertDirectory, buildDirectory } from './lib/hiperber-stores.mjs';

const api = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SERVICE_ROLE;
const dryRun = process.env.DRY_RUN === '1';
const minStores = Number(process.env.MIN_STORES || 65);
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

const count = async (path) => {
  const response = await rest(`${path}&limit=1`, { headers: { Prefer: 'count=exact' } });
  const total = Number(response.headers.get('content-range')?.split('/')[1]);
  if (!Number.isFinite(total)) throw new Error('No se pudo contar las filas');
  return total;
};

async function main() {
  console.log(`[hiperber-stores] inicio ${started}${dryRun ? ' (DRY RUN)' : ''}`);
  // La respuesta empieza con un BOM: se quita antes de leer el JSON.
  const text = (await (await request(STORES_URL, { headers: { 'User-Agent': 'Mozilla/5.0 (QueFalta directorio de tiendas)' } })).text()).replace(/^﻿/, '');
  const rows = JSON.parse(text);
  if (!Array.isArray(rows)) throw new Error('El localizador no cumple el formato esperado');

  const directory = buildDirectory(rows, { today, syncedAt: started });
  const { stores } = directory;
  console.log(`[hiperber-stores] ${rows.length} registros · ${stores.length} tiendas · ${directory.rejected} rechazadas`);
  for (const label of directory.corrected) console.log(`[hiperber-stores] ubicacion corregida ${label}`);
  for (const label of directory.unlocated) console.log(`[hiperber-stores] sin coordenadas ${label}`);
  for (const label of directory.unknownCities) console.log(`[hiperber-stores] localidad sin revisar ${label}`);
  for (const label of directory.withHours) console.log(`[hiperber-stores] publica horario (se ignora) ${label}`);
  for (const issue of directory.issues) console.log(`[hiperber-stores] incidencia ${issue}`);
  if (process.env.OUTPUT_FILE) await writeFile(process.env.OUTPUT_FILE, JSON.stringify(directory, null, 1));

  const previousCount = api && secret ? await count(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id`) : 0;
  assertDirectory(directory, { minStores, previousCount });
  console.log(`[hiperber-stores] comprobaciones superadas (${previousCount} tiendas publicadas antes)`);
  if (dryRun) return;

  await rest('stores', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(stores) });
  // Las tiendas que ya no publica se retiran después de guardar las nuevas.
  const before = encodeURIComponent(started);
  await rest(`stores?chain=eq.${CHAIN}&published=is.true&synced_at=lt.${before}`,
    { method: 'PATCH', body: JSON.stringify({ published: false, retired_at: started }) });
  if (await count(`stores?chain=eq.${CHAIN}&published=is.true&select=external_id`) !== stores.length) throw new Error('Falló la verificación de tiendas');
  console.log('[hiperber-stores] OK: tiendas verificadas');
}

main().catch((error) => { console.error('[hiperber-stores] ERROR', error.message); process.exitCode = 1; });
