// Carga del surtido completo de la serie «Todos los [producto] de [cadena]».
// Una sola carga por compilación: todas las páginas (y los enlaces desde las
// comparativas) leen el mismo resultado.

import { apiConfigured, searchStore } from './comparadorApi.js';
import { matches } from './preciosSeo.js';
import { REFERENCE_CP } from '../data/comparadorZonas.js';
import { CADENAS_NAVIDAD, MARCA_PROPIA, MIN_PRODUCTOS, PRODUCTOS_NAVIDAD } from '../data/navidadCadenas.js';

const LIMIT = 200;
const CONCURRENCY = 4;

async function withRetries(fn, tries = 3) {
  for (let i = 1; ; i += 1) {
    try { return await fn(); } catch (e) { if (i >= tries) throw e; await new Promise((r) => setTimeout(r, 800 * i)); }
  }
}

async function surtido(store, config) {
  const seen = new Map();
  for (const q of config.queries) {
    const items = await withRetries(() => searchStore(store, q, REFERENCE_CP[store], { limit: LIMIT }));
    for (const i of items) if (matches(i, config)) seen.set(i.uid, i);
  }
  return [...seen.values()].sort((a, b) => a.ppu - b.ppu || a.price - b.price);
}

const mediana = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

function resumen(store, rows) {
  const marca = MARCA_PROPIA[store];
  const propios = rows.filter((r) => marca.re.test(r.name.toLowerCase()));
  return {
    store,
    rows,
    total: rows.length,
    best: rows[0],
    worst: rows[rows.length - 1],
    mediana: mediana(rows.map((r) => r.ppu)),
    propios: propios.length,
    marca: marca.nombre,
    bestPropio: propios[0] ?? null,
  };
}

async function load() {
  if (!apiConfigured) throw new Error('Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY: no se pueden generar las páginas de Navidad.');
  const out = Object.fromEntries(PRODUCTOS_NAVIDAD.map((p) => [p.slug, {}]));
  const tasks = PRODUCTOS_NAVIDAD.flatMap((p) => CADENAS_NAVIDAD.map((store) => [p, store]));
  let next = 0;
  let failures = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < tasks.length) {
      const [p, store] = tasks[next++];
      try {
        const rows = await surtido(store, p);
        if (rows.length >= MIN_PRODUCTOS) out[p.slug][store] = resumen(store, rows);
      } catch {
        failures += 1;
      }
    }
  }));
  if (failures > tasks.length * 0.1) throw new Error(`Navidad: fallaron ${failures} de ${tasks.length} consultas al catálogo.`);
  return { updated: new Date().toISOString().slice(0, 10), productos: out };
}

let cached = null;

/** { updated, productos: { [producto]: { [cadena]: resumen } } } — solo las combinaciones publicables. */
export function loadNavidad() {
  cached ??= load().catch((e) => { cached = null; throw e; });
  return cached;
}
