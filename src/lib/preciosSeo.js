// Datos de las páginas /precios/: se consultan UNA vez al compilar la web y
// quedan escritos en el HTML (lo que lee Google). Sin datos, la compilación
// falla a propósito: Amplify mantiene la versión anterior publicada, que es
// mejor que publicar páginas vacías.

import { apiConfigured, norm, searchStore } from './comparadorApi.js';
import { MIN_STORES, PRODUCTS } from '../data/preciosProductos.js';
import { REFERENCE_CP } from '../data/comparadorZonas.js';

const STORES = Object.keys(REFERENCE_CP);
const CONCURRENCY = 4;
const RETRIES = 3;
const SEARCH_LIMIT = 100;
// Un producto que la cadena dejó de publicar conserva su último precio (a veces, el
// de una promoción acabada). Si va más de estos días por detrás de los demás, no cuenta.
const STALE_MS = 14 * 24 * 60 * 60 * 1000;

const tokens = (name) => norm(name).replace(/[^a-z0-9ñ]+/g, ' ').split(/\s+/).filter(Boolean);

/** `not` en singular vale también para el plural («yogur» quita «yogures»); en plural, es exacto
 *  («docenas» quita las cajas de 10 docenas, no «1 docena»). */
const excludes = (w, token) => token === w || token === `${w}s` || token === `${w}es`;

/** ¿Este resultado es de verdad el producto de la página? */
export function matches(item, config) {
  if (item.unit !== config.unit || item.ppu == null) return false;
  // Agotado: la cadena mantiene la ficha, a veces con un precio viejo, pero no se puede comprar.
  if (item.soldOut) return false;
  if (item.ppu < config.range[0] || item.ppu > config.range[1]) return false;
  const words = tokens(item.name);
  const hasWord = (w) => words.some((t) => t === w || t.startsWith(w));
  if (!config.must.every(hasWord)) return false;
  // `any`: al menos una de estas palabras (p. ej. turrón «blando» o «de Jijona»).
  if (config.any && !config.any.some(hasWord)) return false;
  // `norm` también aquí: los nombres llegan sin tildes ni eñes, y «boloñesa» no casaría nunca.
  return !config.not.some((w) => words.some((t) => excludes(norm(w), t)));
}

async function withRetries(fn) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
    }
  }
}

/** Ejecuta las tareas de pocas en pocas: la base de datos también sirve a la app. */
async function pool(tasks, size) {
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < tasks.length) {
      const task = tasks[next];
      next += 1;
      await task();
    }
  }));
}

const byPpu = (a, b) => a.ppu - b.ppu || a.price - b.price;

/**
 * Todos los productos de una cadena que encajan, del más barato por unidad al
 * más caro. `queries` permite buscar varias veces (los catálogos llaman al
 * mismo producto de formas distintas); por defecto, `query`.
 */
async function matchesIn(store, config) {
  const seen = new Map();
  let newest = 0;
  for (const q of config.queries ?? [config.query]) {
    const items = await withRetries(() => searchStore(store, q, REFERENCE_CP[store], { limit: SEARCH_LIMIT, withBrand: true, withStatus: true }));
    for (const i of items) {
      newest = Math.max(newest, Date.parse(i.syncedAt) || 0);
      if (matches(i, config)) seen.set(i.uid, i);
    }
  }
  const current = (i) => !i.syncedAt || newest - Date.parse(i.syncedAt) <= STALE_MS;
  return [...seen.values()].filter(current).sort(byPpu);
}

/**
 * `perStore`: lista por cadena con todos sus productos que encajan. `rows` es
 * la opción más barata de cada una (la tabla); `items`, todos (los apartados
 * de formatos, marcas, cadena a cadena…).
 */
function summarize(config, perStore) {
  const rows = perStore.map((list) => list[0]).sort(byPpu);
  const items = perStore.flat().sort(byPpu);
  const best = rows[0];
  const worst = rows[rows.length - 1];
  const average = rows.reduce((sum, r) => sum + r.ppu, 0) / rows.length;
  return {
    ...config,
    rows,
    items,
    best,
    worst,
    average,
    spreadPct: Math.round(((worst.ppu - best.ppu) / worst.ppu) * 100),
  };
}

async function load() {
  if (!apiConfigured) {
    throw new Error('Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY: no se pueden generar las páginas de /precios/.');
  }
  const offers = new Map(PRODUCTS.map((p) => [p.slug, []]));
  let failures = 0;
  const tasks = PRODUCTS.flatMap((config) => STORES.map((store) => async () => {
    try {
      const found = await matchesIn(store, config);
      if (found.length) offers.get(config.slug).push(found);
    } catch {
      failures += 1;
    }
  }));
  await pool(tasks, CONCURRENCY);
  const total = tasks.length;
  if (failures > total * 0.1) throw new Error(`/precios/: fallaron ${failures} de ${total} consultas al catálogo.`);
  return {
    updated: new Date().toISOString().slice(0, 10),
    failures,
    products: PRODUCTS
      .filter((p) => offers.get(p.slug).length >= MIN_STORES)
      .map((p) => summarize(p, offers.get(p.slug))),
  };
}

let cached = null;

/** Todos los productos publicables. Una sola carga por compilación. */
export function loadPrecios() {
  cached ??= load().catch((error) => { cached = null; throw error; });
  return cached;
}

const single = new Map();

/**
 * Un solo producto de /precios/ (los artículos del blog citan su ranking sin
 * cargar todos). Mismas reglas que la página: null si no llega a MIN_STORES.
 */
export function loadPrecio(slug) {
  if (!single.has(slug)) {
    single.set(slug, (async () => {
      if (cached) return { updated: (await cached).updated, product: (await cached).products.find((p) => p.slug === slug) ?? null };
      const config = PRODUCTS.find((p) => p.slug === slug);
      if (!config) throw new Error(`/precios/: no existe el producto «${slug}».`);
      if (!apiConfigured) throw new Error('Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY.');
      const offers = [];
      let failures = 0;
      await pool(STORES.map((store) => async () => {
        try {
          const found = await matchesIn(store, config);
          if (found.length) offers.push(found);
        } catch {
          failures += 1;
        }
      }), CONCURRENCY);
      if (failures > STORES.length * 0.1) throw new Error(`/precios/${slug}/: fallaron ${failures} de ${STORES.length} consultas.`);
      return {
        updated: new Date().toISOString().slice(0, 10),
        product: offers.length >= MIN_STORES ? summarize(config, offers) : null,
      };
    })().catch((error) => { single.delete(slug); throw error; }));
  }
  return single.get(slug);
}
