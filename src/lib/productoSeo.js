// Fichas de producto que se generan en HTML al compilar (las que se indexan).
//
// Hay ~235.000 productos: generarlos todos no cabe en una compilación. Se
// eligen los que aportan algo que no tiene la web de cada súper: el MISMO
// producto (mismo EAN) a la venta en al menos MIN_STORES cadenas, para poner la
// comparación exacta en el HTML. De cada EAN se publica UNA ficha (la cadena con
// la ficha más completa); las demás fichas existen igualmente, pero se pintan en
// el navegador y van con noindex (ver pages/producto/index.astro).
//
// Sin datos, la compilación falla a propósito, como en /precios/: Amplify
// mantiene la versión anterior publicada.

import { REFERENCE_CP, STORES } from '../data/comparadorZonas.js';
import {
  TABLES, apiConfigured, columnsFor, isSimilar, keyWords, nameTokens, rest, restAll, toProduct, valid, variantsOf,
} from './comparadorApi.js';
import { EAN_STORES, detailColumns, detailScore, eanVariants, toDetail } from './productoApi.js';
import { markGenerated } from './fichas.js';
import { BRAND_COLUMN, CATALAN_PRODUCTS, lastLocationChanges, locationFilter, resolveBmLocation } from './comparadorApi.js';
import { DROP_COLS, hasDrops } from './bajadas.js';
import { fetchHistories, fetchHistorySummary, hasHistory, usableHistory } from './historicoPrecios.js';

/**
 * En `astro dev` las fichas no se generan (cargarlas tarda ~40 s). Con
 * QF_DEV_FICHAS=1 sí: para revisar el diseño de la ficha en local.
 */
export const devFichas = () => !import.meta.env?.DEV || process.env.QF_DEV_FICHAS === '1';

export const MIN_STORES = 2;
const BATCH = 100;
const CONCURRENCY = 4;
// Supabase puede dar 500/timeout puntuales (p. ej. mientras corren los syncs):
// se espera lo bastante (3+6+9+12+15 s) antes de rendirse y romper el build.
const RETRIES = 6;
const STORE_ORDER = STORES.map((s) => s.key);

// Ficha de la cadena (no la de una tienda concreta) para Lidl y BM.
const tableOf = (store) => (store === 'lidl' ? 'lidl_products' : store === 'bm' ? 'bm_products' : `${TABLES[store]}_products`);
// Hiperber guarda una fila por centro: solo las del centro de referencia.
const scopeOf = (store) => {
  const filter = locationFilter(store, REFERENCE_CP[store]);
  return filter ? `&${filter}` : '';
};

async function withRetries(fn) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, 3000 * attempt));
    }
  }
}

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

/** EAN normalizado (sin ceros a la izquierda) o null. */
const eanKey = (ean) => eanVariants(ean)[0] ?? null;

// Historial de precio que guardan los syncs (ver lib/bajadas.js). No todas las
// tablas lo tienen: se comprueba una vez por cadena, sin reintentos.
const changeCols = new Map(); // store → Promise<boolean>
function hasChangeCols(store) {
  if (!changeCols.has(store)) {
    changeCols.set(store, hasDrops(store)
      ? rest(`${tableOf(store)}?select=${DROP_COLS}&limit=1`).then(() => true, () => false)
      : Promise.resolve(false));
  }
  return changeCols.get(store);
}

// Último cambio por producto en la ubicación BM de referencia (una carga por
// compilación). Si falla, las fichas de BM salen sin historial.
let bmChangesPromise = null;
function bmReferenceChanges() {
  bmChangesPromise ??= resolveBmLocation(REFERENCE_CP.bm)
    .then((location) => (location ? withRetries(() => lastLocationChanges('bm', location)) : new Map()))
    .catch(() => new Map());
  return bmChangesPromise;
}

/** Último cambio de precio de la fila, solo si el precio mostrado es el de la tabla
 *  (sin oferta ni precio regional, que no son los que guarda el historial). */
function changeOf(r, d) {
  const was = Number(r.prev_unit_price);
  const now = Number(r.unit_price);
  if (!(was > 0) || !r.price_changed_at || !(Math.abs(now - d.price) < 0.005)) return null;
  return { was, at: String(r.price_changed_at) };
}

// Histórico de precios (uid → serie) de los productos cargados con fetchDetails.
const histories = new Map();
let summaryPromise = null;
const historySummary = () => {
  summaryPromise ??= withRetries(fetchHistorySummary).catch((error) => { summaryPromise = null; throw error; });
  return summaryPromise;
};

/** Las fichas con su historial de precio (page.history), el de las demás cadenas y el contexto. */
async function withHistory(pages) {
  const summary = await historySummary();
  const tracked = { products: [...summary.values()].reduce((n, s) => n + s.products, 0), stores: summary.size };
  return pages.map((page) => {
    const raw = histories.get(page.detail.uid);
    if (!usableHistory(raw, page.detail.price)) return page;
    const others = page.same.flatMap((r) => {
      const o = histories.get(r.uid);
      if (!usableHistory(o, r.price)) return [];
      return [{ store: r.store, id: r.id, from: o.h[0][1], now: o.h.at(-1)[1], changed: o.h.length > 1 }];
    });
    return { ...page, history: { ...raw, others, summary: { context: summary.get(page.store) ?? null, tracked } } };
  });
}

/** Fichas completas (uid → ficha) de los ids pedidos por cadena (store → ids). */
async function fetchDetails(wanted, lang = 'es') {
  const details = new Map();
  const tasks = [];
  for (const [store, ids] of wanted) {
    // BM guarda el historial por ubicación: el de la de referencia, de una vez.
    const bmChanges = store === 'bm' && lang === 'es' ? await bmReferenceChanges() : null;
    const withChange = !bmChanges && lang === 'es' && await hasChangeCols(store);
    const cols = `${detailColumns(store, lang)}${withChange ? `,${DROP_COLS}` : ''}`;
    for (let i = 0; i < ids.length; i += BATCH) {
      const chunk = ids.slice(i, i + BATCH);
      tasks.push(async () => {
        const list = encodeURIComponent(`(${chunk.map((id) => JSON.stringify(id)).join(',')})`);
        if (lang === 'es' && hasHistory(store)) {
          const series = await withRetries(() => fetchHistories(store, chunk));
          for (const [id, raw] of series) histories.set(`${store}:${id}`, raw);
        }
        const rows = await withRetries(() => rest(`${tableOf(store)}?select=${cols}&id=in.${list}&published=eq.true${scopeOf(store)}`));
        for (const r of rows) {
          const d = toDetail(store, r, REFERENCE_CP[store], lang);
          if (!valid(d)) continue;
          if (withChange) d.change = changeOf(r, d);
          if (bmChanges) {
            const c = bmChanges.get(String(r.id));
            d.change = c && Math.abs(c.now - d.price) < 0.005 ? { was: c.was, at: c.at } : null;
          }
          details.set(d.uid, d);
        }
      });
    }
  }
  await pool(tasks, CONCURRENCY);
  return details;
}

async function load() {
  if (!apiConfigured) {
    throw new Error('Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY: no se pueden generar las fichas de /producto/.');
  }

  // 1. Todos los productos con EAN, en ligero (sin ficha), agrupados por EAN.
  const groups = new Map(); // ean → Map(store → producto más barato)
  await pool(EAN_STORES.map((store) => async () => {
    const rows = await withRetries(() => restAll(
      `${tableOf(store)}?select=${columnsFor(store, 'es')},ean&published=eq.true&ean=not.is.null${scopeOf(store)}&order=id.asc`,
    ));
    for (const r of rows) {
      const key = eanKey(r.ean);
      if (!key) continue;
      const p = toProduct(store, r, REFERENCE_CP[store], 'es');
      if (!valid(p)) continue;
      if (!groups.has(key)) groups.set(key, new Map());
      const byStore = groups.get(key);
      if (!byStore.has(store) || p.price < byStore.get(store).price) byStore.set(store, { ...p, ean: r.ean });
    }
  }), CONCURRENCY);

  const shared = [...groups.entries()].filter(([, byStore]) => byStore.size >= MIN_STORES);

  // 2. Ficha completa de cada miembro, para elegir la mejor de cada EAN.
  const wanted = new Map(); // store → ids
  for (const [, byStore] of shared) {
    for (const [store, p] of byStore) {
      if (!wanted.has(store)) wanted.set(store, []);
      wanted.get(store).push(p.id);
    }
  }
  const details = await fetchDetails(wanted);

  // 3. Una página por EAN: la ficha más completa; el resto, su comparación.
  const pages = [];
  for (const [, byStore] of shared) {
    const members = [...byStore.values()].map((p) => details.get(p.uid)).filter(Boolean);
    if (members.length < MIN_STORES) continue;
    members.sort((a, b) => detailScore(b) - detailScore(a) || STORE_ORDER.indexOf(a.store) - STORE_ORDER.indexOf(b.store));
    const [main, ...others] = members;
    // La comparación solo lleva lo que se pinta: nada de textos de ficha ajenos.
    const same = others
      .map(({ info, nutritionIndex, ...light }) => light)
      .sort((a, b) => a.price - b.price);
    pages.push({ store: main.store, id: main.id, detail: main, same });
  }

  if (!pages.length) throw new Error('/producto/: no ha salido ninguna ficha con el mismo EAN en varias cadenas.');
  return { updated: new Date().toISOString().slice(0, 10), pages: await withHistory(pages) };
}

let cached = null;

/** Fichas que se generan en HTML. Una sola carga por compilación. */
export function loadProductPages() {
  cached ??= load().catch((error) => { cached = null; throw error; });
  return cached;
}

/* ─────────────────── Fichas de marca propia (marca blanca) ─────────────────── */
// Una marca propia (Hacendado…) solo se vende en su cadena: nunca comparte EAN
// y no entra en las fichas de arriba, aunque es lo que más se busca. Se publica
// si tiene alternativas PARECIDAS (mismo tipo de producto, otra marca) en al
// menos MIN_SIMILAR_STORES cadenas. El emparejado es el mismo, por nombre, que
// usa el comparador público (keyWords + isSimilar), hecho en memoria con el
// catálogo entero, y se compara por precio por kilo, litro o unidad. La ficha
// lo dice claro: son productos parecidos, no el mismo (ver SimilarProducts).

// Marcas propias por cadena: [nombre que se muestra, patrón]. Para añadir una
// cadena basta con su entrada. En las cadenas de BRAND_COLUMN el patrón se
// prueba contra la columna `brand` normalizada (minúsculas, sin acentos ni ®);
// en el resto (Mercadona, Carrefour), contra el nombre del producto.
// Medido en BD el 26-11-2026: solo marcas EXCLUSIVAS de la cadena (IFA, Alteza
// o Selex se venden en varias y darían fichas casi iguales).
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exact = (...names) => names.map((n) => [n, new RegExp(`^${escapeRe(plainBrand(n))}$`)]);
const EROSKI_BRANDS = [['Eroski', /^eroski\b/], ['Eroski Basic', /^e\.? ?basic\b/], ['Seleqtia', /^seleqtia\b/], ['Belle', /^belle$/]];
export const OWN_BRANDS = {
  mercadona: [['Hacendado', /\bhacendado\b/i], ['Deliplus', /\bdeliplus\b/i], ['Bosque Verde', /\bbosque verde\b/i], ['Compy', /\bcompy\b/i]],
  carrefour: [['Carrefour', /\bcarrefour\b/i]],
  esclat: [['Bonpreu', /^bonpreu\b/]],
  lidl: exact(
    'Realvalle', 'Milbona', 'Chef Select', 'Cien', 'W5', 'Kania', 'Ocean Sea', 'Deluxe', 'La Cestera', 'Freshona',
    'Sondey', 'Alesto', 'Roncero', 'Baresa', 'Snack Day', 'Nixe', 'Bellarom', 'Freeway', 'Lord Nelson', 'Fin Carré',
    'Dentalux', 'Combino', 'Formil', 'Lupilu', 'Solevita', 'Crownfield', 'Dulano', 'Maribel', 'Tastino', 'Campo Largo',
    'Belbake', 'Gelatelli', 'Mister Choc', 'Vemondo', 'Sweet Corner', 'Floralys', 'Pikok', 'Favorina', 'Italiamo', 'Vitasia',
  ),
  dia: [['Dia', /^(gran )?dia\b|\bde dia$/]],
  aldi: exact(
    'Milsani', 'Lacura', 'La Tabla', 'Esselt', 'Choceur', 'El Horno', 'Cucina', 'Golden Seafood', 'Biscotto', 'All Seasons',
    'Seasons Best', 'Sun Snacks', 'Sal de Plata', 'Power Force', 'Moser Roth', 'Romeo', 'La Cocina', 'Flete', 'La Villa',
    'Barissimo', 'Tandil', 'Golden Bridge', 'Daylicious', 'El Cultivador', "Rio d'Oro", 'Cachet', 'Le Gusto', 'Sweet Land',
    'GutBio', 'Asia Green Garden', 'Dentitex', 'Westminster', 'Myvay', 'Mucci', 'River', "Trader Joe's",
  ),
  alcampo: [['Alcampo', /\balcampo\b|^auchan\b/]],
  consum: [['Consum', /^consum\b/]],
  eroski: EROSKI_BRANDS,
  caprabo: EROSKI_BRANDS,
  condis: [['Condis', /^condis\b/]],
  bm: [['BM', /^bm\b/]],
  ametller: [['Ametller Origen', /^ametller origen\b/]],
  froiz: [['Froiz', /^froiz\b/]],
  sorli: [['Sorli', /^sorli\b/]],
  plusfresc: [['Plusfresc', /^plusfresc\b/]],
  ahorramas: [['Alipende', /^alipende\b/]],
  eljamon: [['El Jamón', /^el jamon$/]],
};
export const MIN_SIMILAR_STORES = 2;
const MAX_SIMILAR = 8;
// Precio por unidad fuera de ×3 o ÷3 del producto: emparejado dudoso (otro
// formato, un aparato frente a su recambio, un dato mal guardado…).
const PPU_RATIO = 3;

export function plainBrand(s) {
  return (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[®™]/g, '').replace(/\s+/g, ' ').trim();
}
export const ownBrandOf = (store, name, brand) => {
  const text = BRAND_COLUMN.has(store) ? plainBrand(brand) : name;
  return text ? OWN_BRANDS[store]?.find(([, re]) => re.test(text))?.[0] ?? null : null;
};

/** Marcas propias que de verdad tienen fichas, de más a menos («Milbona, Realvalle y 12 más»). */
export function ownBrandSummary(pages, max = 4) {
  const count = new Map();
  for (const p of pages) if (p.ownBrand) count.set(p.ownBrand, (count.get(p.ownBrand) ?? 0) + 1);
  const names = [...count].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  if (names.length <= max) return names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : (names[0] ?? '');
  return `${names.slice(0, max).join(', ')} y ${names.length - max} más`;
}

// Más estricto que el comparador del navegador (2 palabras clave), porque esto
// se publica para Google: 3 palabras clave, sin las submarcas de la cadena, y
// estas variantes deben coincidir en los dos sentidos (salchichas de cerdo ≠ de
// pollo, queso gouda ≠ fundido).
const STRICT_KEYS = 3;
// Palabras de las marcas propias de cada cadena: no describen el producto.
const SUB_BRANDS = new Map(Object.entries(OWN_BRANDS).map(([store, list]) => [
  store, new Set([...list.flatMap(([n]) => plainBrand(n).split(/[^a-z0-9ñ]+/)), ...(store === 'mercadona' ? ['fussion'] : [])].filter(Boolean)),
]));
const STRICT_VARIANTS = [
  'cerdo', 'pollo', 'pavo', 'ternera', 'vacuno', 'cordero', 'conejo', 'iberico', 'serrano', 'york',
  'atun', 'salmon', 'merluza', 'bacalao', 'gamba', 'gambas', 'langostino', 'langostinos',
  'gouda', 'manchego', 'emmental', 'edam', 'cheddar', 'mozzarella', 'brie', 'fundido', 'rallado', 'curado', 'semicurado', 'tierno',
  'blanco', 'negro', 'leche', 'relleno', 'rellenas', 'rellenos',
  // Aceite de orujo ≠ aceite de oliva (más barato: salía como «alternativa»).
  'orujo',
];
const strictVariants = (name) => {
  const t = new Set(nameTokens(name));
  return STRICT_VARIANTS.filter((v) => t.has(v)).join(',');
};
// Las claves se buscan como PRINCIPIO de palabra: en singular, «croissant»
// encuentra «croissant» y «croissants»; en plural solo el plural.
const singular = (k) => (k.length >= 5 && k.endsWith('s') && !k.endsWith('ss') ? k.slice(0, -1) : k);
const strictKeys = (name, store) => {
  const sub = SUB_BRANDS.get(store) ?? new Set();
  return keyWords(name, STRICT_KEYS + sub.size).filter((k) => !sub.has(k)).slice(0, STRICT_KEYS).map(singular);
};

// Índice por las 4 primeras letras de cada palabra: isSimilar acepta palabras
// que EMPIEZAN por la clave («galleta» → «galletas»).
const PREFIX = 4;
const prefixOf = (w) => w.slice(0, PREFIX);
const words = (name) => [...new Set((name ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9ñ]+/g, ' ').split(/\s+/).filter(Boolean))];

/** Alternativas parecidas de `p` en otras cadenas: la más barata por kg/l/ud de cada una. */
function similarOf(p, index) {
  if (p.ppu == null || !p.unit) return [];
  const keys = strictKeys(p.name, p.store);
  if (!keys.length) return [];
  const sourceVariants = variantsOf(p.name);
  const sourceStrict = strictVariants(p.name);
  const best = new Map();
  for (const c of index.get(prefixOf(keys[0])) ?? []) {
    if (c.store === p.store || c.ppu == null || c.unit !== p.unit) continue;
    const ratio = c.ppu / p.ppu;
    if (!(ratio >= 1 / PPU_RATIO && ratio <= PPU_RATIO)) continue;
    if (!isSimilar(p, c, keys, sourceVariants) || strictVariants(c.name) !== sourceStrict) continue;
    const cur = best.get(c.store);
    if (!cur || c.ppu < cur.ppu || (c.ppu === cur.ppu && c.price < cur.price)) best.set(c.store, c);
  }
  return [...best.values()].sort((a, b) => a.ppu - b.ppu || a.price - b.price);
}

const lightAlt = ({ uid, id, store, label, format, price, ppu, unit, image }) => ({ uid, id, store, label, format, price, ppu, unit, image });

/** Catálogo entero en ligero de todas las cadenas + índice por prefijos. Una vez por compilación. */
let catalogCached = null;
function loadCatalogIndex() {
  catalogCached ??= (async () => {
    const catalogs = new Map();
    await pool(STORES.map(({ key }) => async () => {
      const brandCol = OWN_BRANDS[key] && BRAND_COLUMN.has(key) ? ',brand' : '';
      const rows = await withRetries(() => restAll(`${tableOf(key)}?select=${columnsFor(key, 'es')}${brandCol}&published=eq.true${scopeOf(key)}&order=id.asc`));
      catalogs.set(key, rows.map((r) => {
        const p = toProduct(key, r, REFERENCE_CP[key], 'es');
        return p && brandCol ? { ...p, rawBrand: r.brand } : p;
      }).filter(valid));
    }), CONCURRENCY);
    const index = new Map();
    for (const list of catalogs.values()) {
      for (const p of list) {
        for (const w of words(p.name)) {
          const k = prefixOf(w);
          if (!index.has(k)) index.set(k, []);
          index.get(k).push(p);
        }
      }
    }
    for (const [k, list] of index) index.set(k, [...new Set(list)]);
    return { catalogs, index };
  })().catch((error) => { catalogCached = null; throw error; });
  return catalogCached;
}

async function loadOwnBrand() {
  if (!apiConfigured) throw new Error('Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY: no se pueden generar las fichas de marca propia.');

  // 1. Catálogo entero en ligero de todas las cadenas (precio de referencia).
  const { catalogs, index } = await loadCatalogIndex();

  // 2. Productos de marca propia con alternativas en suficientes cadenas.
  const chosen = [];
  for (const store of Object.keys(OWN_BRANDS)) {
    for (const p of catalogs.get(store) ?? []) {
      const brand = ownBrandOf(store, p.name, p.rawBrand);
      if (!brand) continue;
      const similar = similarOf(p, index);
      if (similar.length >= MIN_SIMILAR_STORES) chosen.push({ p, brand, similar });
    }
  }

  // 3. Ficha completa del producto (las alternativas van en ligero).
  const wanted = new Map();
  for (const { p } of chosen) {
    if (!wanted.has(p.store)) wanted.set(p.store, []);
    wanted.get(p.store).push(p.id);
  }
  const details = await fetchDetails(wanted);
  const pages = [];
  for (const { p, brand, similar } of chosen) {
    const detail = details.get(p.uid);
    if (!detail) continue;
    pages.push({
      kind: 'own',
      store: p.store,
      id: p.id,
      ownBrand: brand,
      detail: { ...detail, brand: detail.brand || brand },
      same: [],
      similarStores: similar.length,
      cheaperStores: similar.filter((c) => c.ppu < p.ppu - 0.005).length,
      similar: similar.slice(0, MAX_SIMILAR).map(lightAlt),
    });
  }
  if (!pages.length) throw new Error('/producto/: no ha salido ninguna ficha de marca propia con alternativas.');
  return withHistory(pages);
}

let ownCached = null;

/** Fichas de marca propia que se generan en HTML. Una sola carga por compilación. */
export function loadOwnBrandPages() {
  ownCached ??= loadOwnBrand().catch((error) => { ownCached = null; throw error; });
  return ownCached;
}

/* ─────────────── Otros formatos del mismo producto (05-12-2026) ─────────────── */
// El mismo producto en otro tamaño en la MISMA cadena (bote de 300 g ↔ paquete
// de 1 kg): mismo nombre una vez quitadas las cantidades y el tipo de envase.
// Si un formato sale más barato por kilo que la alternativa de otra cadena, la
// ficha lo dice antes: no hace falta cambiar de súper para ahorrar.
// Prueba con un solo producto antes de extenderlo a todas las fichas.
const FORMATS_PILOT = new Set([
  'mercadona:29006', // Bicarbonato de sodio Hacendado 300 g (comparado con RadarSuper)
]);
const MAX_FORMATS = 6;
const PACK_WORDS = /\b(bote|botella|paquete|bolsa|caja|lata|tarro|brick|garrafa|pack|malla|bandeja|tubo|frasco|envase|sobre|estuche|granel|pieza)s?\b/g;
const QTY_WORDS = /\b\d+(?:[.,]\d+)?\s*(?:x\s*\d+(?:[.,]\d+)?\s*)?(?:ml|cl|l|g|gr|kg|ud|uds|unidades|u)\b/g;
const formatKey = (name) => plain(name).replace(QTY_WORDS, ' ').replace(PACK_WORDS, ' ').replace(/[^a-z0-9ñ]+/g, ' ').trim();

const formatsByStore = new Map();

/** Otros tamaños del producto de `page` en su misma cadena, de más barato a más caro por unidad. */
export async function otherFormats(page) {
  if (!FORMATS_PILOT.has(`${page.store}:${page.id}`)) return [];
  const { catalogs } = await loadCatalogIndex();
  if (!formatsByStore.has(page.store)) {
    const byKey = new Map();
    for (const p of catalogs.get(page.store) ?? []) {
      const k = formatKey(p.name);
      if (!k) continue;
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(p);
    }
    formatsByStore.set(page.store, byKey);
  }
  const self = (catalogs.get(page.store) ?? []).find((p) => p.id === String(page.id));
  if (!self) return [];
  const unit = page.detail.unit ?? self.unit;
  return (formatsByStore.get(page.store).get(formatKey(self.name)) ?? [])
    .filter((p) => p.id !== self.id && p.ppu != null && p.unit === unit)
    .sort((a, b) => a.ppu - b.ppu || a.price - b.price)
    .slice(0, MAX_FORMATS)
    .map(lightAlt);
}

/* ─────────────── Catálogo completo de algunas cadenas (F3, 01-12-2026) ─────────────── */
// En las cadenas más buscadas se publica ficha de (casi) todo el catálogo, no
// solo de lo que comparte EAN o es marca propia con alternativas: RadarSuper
// indexa el catálogo entero y nos ganaba en cada producto sin ficha. Entra
// cualquier producto que no tenga ya ficha (EAN o marca propia) y que aporte
// algo: al menos una alternativa parecida en otra cadena, o ingredientes o
// tabla nutricional. Tipo «solo» (`kind: 'solo'`): la ficha compara con alternativas
// parecidas igual que la de marca propia, sin decir que lo es.
export const FULL_CATALOG_STORES = ['mercadona', 'lidl'];

// Cadenas con ficha para TODOS sus productos a la venta, sin el filtro de contenido
// mínimo de abajo (Lidl no publica ingredientes; pedido 27-12-2026).
const EVERY_PRODUCT_STORES = new Set(['lidl']);

// Fichas que se publican aunque no pasen el filtro de contenido mínimo de abajo
// (sin alternativas parecidas ni ingredientes/nutrición). Formato 'cadena:id'.
const FORCE_FULL_CATALOG = new Set([
  'mercadona:67820', // Panettone con pasas y naranja Hacendado (pedido 02-12-2026)
]);

async function loadFullCatalog() {
  const [{ catalogs, index }, { pages: eanPages }, ownPages] = await Promise.all([loadCatalogIndex(), loadProductPages(), loadOwnBrandPages()]);
  // Ya tienen ficha, o son el mismo producto (EAN) que la ficha de otra cadena.
  const taken = new Set();
  for (const p of eanPages) {
    taken.add(`${p.store}:${p.id}`);
    for (const s of p.same) taken.add(`${s.store}:${s.id}`);
  }
  for (const p of ownPages) taken.add(`${p.store}:${p.id}`);

  const chosen = [];
  for (const store of FULL_CATALOG_STORES) {
    for (const p of catalogs.get(store) ?? []) {
      if (taken.has(p.uid)) continue;
      chosen.push({ p, brand: ownBrandOf(store, p.name, p.rawBrand), similar: similarOf(p, index) });
    }
  }
  const wanted = new Map();
  for (const { p } of chosen) {
    if (!wanted.has(p.store)) wanted.set(p.store, []);
    wanted.get(p.store).push(p.id);
  }
  const details = await fetchDetails(wanted);
  const pages = [];
  for (const { p, brand, similar } of chosen) {
    const detail = details.get(p.uid);
    if (!detail) continue;
    // Sin alternativas, al menos ingredientes o tabla nutricional (algo más que el precio).
    const hasInfo = !!(detail.info.ingredients || detail.info.nutrition);
    if (!similar.length && !hasInfo && !EVERY_PRODUCT_STORES.has(p.store) && !FORCE_FULL_CATALOG.has(p.uid)) continue;
    pages.push({
      kind: brand ? 'own' : 'solo',
      store: p.store,
      id: p.id,
      ...(brand ? { ownBrand: brand } : {}),
      detail: brand ? { ...detail, brand: detail.brand || brand } : detail,
      same: [],
      similarStores: similar.length,
      cheaperStores: similar.filter((c) => c.ppu < p.ppu - 0.005).length,
      similar: similar.slice(0, MAX_SIMILAR).map(lightAlt),
    });
  }
  return withHistory(pages);
}

let fullCached = null;

/** Fichas del catálogo completo de FULL_CATALOG_STORES. Una sola carga por compilación. */
export function loadFullCatalogPages() {
  fullCached ??= loadFullCatalog().catch((error) => { fullCached = null; throw error; });
  return fullCached;
}

/* ───────────────────── Registro de fichas generadas ───────────────────── */

// PostgREST devuelve como mucho 1.000 filas por respuesta (también en RPC).
const SLUG_BATCH = 1000;
let idsCached = null;

/** Slugs de la tabla web_slugs para esos ids (crea los que falten): Map(id → slug). */
async function assignSlugs(store, ids) {
  const out = new Map();
  for (let i = 0; i < ids.length; i += SLUG_BATCH) {
    const chunk = ids.slice(i, i + SLUG_BATCH);
    const rows = await withRetries(() => rest('rpc/assign_web_slugs', {
      body: { p_kind: 'product', p_store: store, p_ids: chunk },
    }));
    for (const r of rows ?? []) out.set(String(r.ref_id), r.slug);
  }
  return out;
}

/**
 * Fichas generadas por cadena con su URL con nombre: store → Map(id → slug).
 * Son las mismas que publica pages/supermercados/[store]/p/[slug].astro. El slug
 * lo da (y lo guarda para siempre) la función assign_web_slugs de Supabase; una
 * ficha sin slug no se publica. Además se marcan en lib/fichas.js, así
 * `productPath` da la dirección limpia en todo lo que se compila después.
 * En `astro dev` no se cargan (tardan ~40 s): todo enlaza a la página base.
 */
export function loadGeneratedIds() {
  if (!devFichas()) return Promise.resolve(new Map());
  // Mini-web de noticias (scripts/build-noticias.mjs): las fichas que hay
  // publicadas de verdad, de /datos/fichas/<súper>.json de la web en línea. Es
  // más rápido que calcularlas y no enlaza fichas que Amplify aún no ha compilado.
  if (process.env.QF_FICHAS_URL) {
    idsCached ??= loadPublishedIds(process.env.QF_FICHAS_URL).catch((error) => { idsCached = null; throw error; });
    return idsCached;
  }
  idsCached ??= Promise.all([loadProductPages(), loadOwnBrandPages(), loadFullCatalogPages()])
    .then(async ([{ pages }, own, full]) => {
      const byStore = new Map();
      for (const p of [...pages, ...own, ...full]) {
        if (!byStore.has(p.store)) byStore.set(p.store, new Set());
        byStore.get(p.store).add(String(p.id));
      }
      const out = new Map();
      await pool([...byStore].map(([store, ids]) => async () => {
        out.set(store, await assignSlugs(store, [...ids].sort()));
      }), CONCURRENCY);
      const fullKeys = new Set(full.map((p) => `${p.store}:${p.id}`));
      for (const [store, slugs] of out) markGenerated([...slugs].map(([id, slug]) => [store, id, slug, fullKeys.has(`${store}:${id}`)]));
      return out;
    })
    .catch((error) => { idsCached = null; throw error; });
  return idsCached;
}

async function loadPublishedIds(base) {
  const keys = [...new Set(STORES.map(({ key }) => key))];
  const out = new Map();
  await Promise.all(keys.map(async (store) => {
    const res = await fetch(new URL(`/datos/fichas/${store}.json`, base));
    if (res.status === 404) return;
    if (!res.ok) throw new Error(`/datos/fichas/${store}.json: HTTP ${res.status}`);
    const slugs = new Map(Object.entries(await res.json()));
    out.set(store, slugs);
    markGenerated([...slugs].map(([id, slug]) => [store, id, slug]));
  }));
  return out;
}

let legacyCached = null;

/**
 * Todas las fichas que han tenido URL alguna vez: store → Set(id), leídas de
 * web_slugs (inmutable, nunca se borran filas). Sirve para que cada dirección
 * antigua /producto/<súper>/<id>/ siga existiendo aunque el producto ya no tenga
 * ficha (retirado por la cadena): entonces redirige a la página de la cadena.
 */
export function loadLegacyProductIds() {
  if (!devFichas()) return Promise.resolve(new Map());
  legacyCached ??= withRetries(() => restAll('web_slugs?select=store,ref_id&kind=eq.product&order=store.asc,ref_id.asc'))
    .then((rows) => {
      const out = new Map();
      for (const r of rows ?? []) {
        if (!out.has(r.store)) out.set(r.store, new Set());
        out.get(r.store).add(String(r.ref_id));
      }
      return out;
    })
    .catch((error) => { legacyCached = null; throw error; });
  return legacyCached;
}

/* ───────────────────── Enlazado interno de las fichas ───────────────────── */
// Google da poco valor a una página que solo está en el sitemap: cada ficha
// indexable recibe enlaces normales desde el directorio /productos/, desde la
// página de su cadena en /supermercados/ y desde fichas relacionadas.

const plain = (s) => (s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Letra del directorio: a-z, o «0-9» para lo que empieza por número o símbolo. */
export function letterOf(label) {
  const c = plain(label).trim().charAt(0);
  return /[a-z]/.test(c) ? c : '0-9';
}

/** Entrada ligera para listas de enlaces. */
export const linkItem = (page) => ({
  store: page.store,
  id: page.id,
  label: page.detail.label,
  price: page.detail.price,
  image: page.detail.image,
  stores: page.same.length + 1,
  low: Math.min(page.detail.price, ...page.same.map((s) => s.price)),
  // Marca propia: nº de cadenas con alternativa y precio por unidad del producto.
  ...(page.kind ? {
    kind: page.kind, alternatives: page.similarStores, ppu: page.detail.ppu, unit: page.detail.unit, category: page.detail.category,
  } : {}),
});

/** Directorio A-Z: [{ letter, items }] ordenado. */
export function productDirectory(pages) {
  const byLetter = new Map();
  for (const page of pages) {
    const letter = letterOf(page.detail.label);
    if (!byLetter.has(letter)) byLetter.set(letter, []);
    byLetter.get(letter).push(linkItem(page));
  }
  return [...byLetter.entries()]
    .map(([letter, items]) => ({ letter, items: items.sort((a, b) => a.label.localeCompare(b.label, 'es')) }))
    .sort((a, b) => (a.letter === '0-9' ? 1 : b.letter === '0-9' ? -1 : a.letter.localeCompare(b.letter)));
}

const groupsCache = new WeakMap();

/** Fichas agrupadas por categoría y por cadena, ya ordenadas (una vez por compilación). */
function groupsOf(pages) {
  if (!groupsCache.has(pages)) {
    const sorted = [...pages].sort((a, b) => a.detail.label.localeCompare(b.detail.label, 'es'));
    const byCategory = new Map();
    const byStoreCategory = new Map();
    const byStore = new Map();
    for (const p of sorted) {
      const c = p.detail.category ?? '';
      if (!byCategory.has(c)) byCategory.set(c, []);
      byCategory.get(c).push(p);
      const sc = `${p.store}|${c}`;
      if (!byStoreCategory.has(sc)) byStoreCategory.set(sc, []);
      byStoreCategory.get(sc).push(p);
      if (!byStore.has(p.store)) byStore.set(p.store, []);
      byStore.get(p.store).push(p);
    }
    groupsCache.set(pages, { byCategory, byStoreCategory, byStore });
  }
  return groupsCache.get(pages);
}

/** Los siguientes de la lista ordenada a partir de `page` (dando la vuelta). */
function after(list, page, limit, skip) {
  const out = [];
  const i = list.indexOf(page);
  for (let k = 1; k < list.length && out.length < limit; k += 1) {
    const p = list[(i + k) % list.length];
    if (p !== page && !skip.has(p)) out.push(p);
  }
  return out;
}

/**
 * Hasta `limit` fichas relacionadas: de la misma categoría y cadena; si faltan,
 * de la misma categoría en otras cadenas y, por último, de la misma cadena. Se
 * toman las siguientes en orden alfabético, así cada ficha enlaza a otras
 * distintas y todas reciben enlaces.
 */
export function relatedPages(pages, page, limit = 8) {
  const { byCategory, byStoreCategory, byStore } = groupsOf(pages);
  const cat = page.detail.category;
  const chosen = cat ? after(byStoreCategory.get(`${page.store}|${cat}`) ?? [], page, limit, new Set()) : [];
  if (cat && chosen.length < limit) chosen.push(...after(byCategory.get(cat) ?? [], page, limit - chosen.length, new Set(chosen)));
  if (chosen.length < limit) chosen.push(...after(byStore.get(page.store) ?? [], page, limit - chosen.length, new Set(chosen)));
  return chosen.map(linkItem);
}

/* ───────────────────── Fichas en catalán ───────────────────── */

let caCached = null;

/**
 * Fichas en catalán (/ca/supermercats/<cadena>/p/<slug>/): solo las de las
 * cadenas que publican los productos en catalán (CATALAN_PRODUCTS). Devuelve
 * uid → ficha completa en catalán (nombre, ingredientes… en catalán cuando la
 * cadena los publica). En `astro dev`, vacío.
 */
export function loadCatalanDetails() {
  if (!devFichas()) return Promise.resolve(new Map());
  // Solo las fichas que tienen versión en catalán (EAN y marca propia): las del
  // catálogo completo (loadFullCatalogPages) solo existen en castellano.
  caCached ??= Promise.all([loadGeneratedIds(), loadProductPages(), loadOwnBrandPages()])
    .then(([slugs, { pages }, own]) => {
      const withCa = new Set([...pages, ...own].map((p) => `${p.store}:${p.id}`));
      const wanted = new Map();
      for (const [store, map] of slugs) {
        if (CATALAN_PRODUCTS.has(store)) wanted.set(store, [...map.keys()].filter((id) => withCa.has(`${store}:${id}`)));
      }
      return fetchDetails(wanted, 'ca');
    })
    .catch((error) => { caCached = null; throw error; });
  return caCached;
}
