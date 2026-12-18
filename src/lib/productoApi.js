// Ficha de producto de la web (/supermercados/<cadena>/p/<slug>/): la misma información
// que la ficha de la app, leída de las tablas del catálogo con el rol anon.
// La usan la isla React (en el navegador, con el CP del visitante) y las
// páginas que se generan al compilar (con el CP de referencia de cada cadena).

import { REFERENCE_CP, STORE_BY_KEY } from '../data/comparadorZonas.js';
import { catalogFoodIndex, storedOffFoodIndex } from './indiceAlimentario.js';
import { DROP_COLS, hasDrops } from './bajadas.js';
import { fichaSlug, hasCatalanFicha } from './fichas.js';
import {
  CATALAN_PRODUCTS, TABLES, columnsFor, lastLocationChanges, locationFilter, resolveBmLocation, resolveLidlStore, rest, toProduct, valid,
} from './comparadorApi.js';

/* ───────────────────────────── Rutas ───────────────────────────── */

export const PRODUCT_BASE = { es: '/producto/', ca: '/ca/producte/' };

// bonÀrea usa «*» en sus ids («03*100908»): no vale en un nombre de carpeta.
const encodeId = (id) => String(id).replace(/\*/g, '~');
const decodeId = (id) => id.replace(/~/g, '*');

/** Cadena de la ficha → carpeta de /supermercados/ (Bonpreu i Esclat es «bonpreu»). */
export const storeFolder = (store) => (store === 'esclat' ? 'bonpreu' : store);

/**
 * URL de una ficha generada: /supermercados/<cadena>/p/<slug>/ (slug con el
 * nombre, de la tabla web_slugs; ver lib/fichas.js). Sin slug conocido (ficha
 * no generada, o `astro dev`), la página base que la pinta en el navegador.
 */
export function productPath(store, id, lang = 'es') {
  const slug = fichaSlug(store, id);
  if (slug && lang === 'es') return `/supermercados/${storeFolder(store)}/p/${slug}/`;
  // En catalán solo hay fichas propias de las cadenas que publican en catalán.
  if (slug && lang === 'ca' && CATALAN_PRODUCTS.has(store) && hasCatalanFicha(store, id)) return `/ca/supermercats/${storeFolder(store)}/p/${slug}/`;
  return productBaseLink(store, id, lang);
}

/** Dirección antigua de la ficha (/producto/<súper>/<id>/, hasta el 27-11-2026): ahora redirige. */
export const legacyProductPath = (store, id) => `${PRODUCT_BASE.es}${store}/${encodeId(id)}/`;

/* ───────────────────────────── Imagen ───────────────────────────── */

/**
 * Foto grande de la ficha: la que se ve en la página y la que se declara a los
 * buscadores (schema Product, og:image, sitemap de imágenes), siempre la MISMA
 * URL para que Google la asocie a la ficha. El catálogo guarda miniaturas de
 * 300–350 px; solo se agrandan las CDN cuyo tamaño mayor está comprobado
 * (2026-11-19). Consum y BM dan 404 en cualquier otro tamaño y Ametller ya
 * sirve el original (1200 px): se quedan como están.
 */
export function largeImage(url) {
  if (!url) return url;
  // Mercadona (imgix): redimensiona a demanda.
  if (url.startsWith('https://prod-mercadona.imgix.net/')) {
    return url.replace(/([?&])h=300(?=&|$)/, '$1h=600').replace(/([?&])w=300(?=&|$)/, '$1w=600');
  }
  // Carrefour: hd_1500x_ existe y pesa menos que hd_700x_.
  if (url.startsWith('https://static.carrefour.es/hd_350x_/')) return url.replace('/hd_350x_/', '/hd_1500x_/');
  // Alcampo (Ocado): solo admite tamaños de una lista; 640x640 es el mayor probado.
  if (url.startsWith('https://www.compraonline.alcampo.es/images-v3/')) return url.replace(/\/300x300\.jpg$/, '/640x640.jpg');
  return url;
}

/** Texto alternativo de la foto: «Leche entera Hacendado 1 L de Mercadona». */
export function productImageAlt(d, storeName, lang = 'es') {
  if (!d?.label) return '';
  const label = d.label.replace(/[.\s]+$/, '');
  const brand = d.brand?.trim();
  const named = brand && !label.toLowerCase().includes(brand.toLowerCase()) ? `${label} ${brand}` : label;
  const format = d.format?.trim();
  const full = format && !named.toLowerCase().includes(format.toLowerCase()) ? `${named} ${format}` : named;
  if (!storeName) return full;
  const of = lang === 'ca' && /^[aeiouàèéíòóúh]/i.test(storeName) ? "d'" : 'de ';
  return `${full} ${of}${storeName}`;
}

/** Página base (noindex) que pinta en el navegador cualquier ficha. */
export const productBaseLink = (store, id, lang = 'es') =>
  `${PRODUCT_BASE[lang] ?? PRODUCT_BASE.es}?p=${store}/${encodeURIComponent(encodeId(id))}`;

/**
 * Enlace a una ficha desde la interfaz (catálogo, ofertas, comparador, «mismo
 * producto»). Si la ficha está generada (~22.000, ver lib/fichas.js), su
 * dirección limpia, que es la que se indexa. Si no, la página base /producto/?p=…,
 * que sí existe (la regla 404 de Amplify REDIRIGE a /404.html y perdería la
 * ruta). Las fichas en catalán aún no se generan: en catalán, siempre la base.
 */
export const productLink = (store, id, lang = 'es') => productPath(store, id, lang);

/** ?p=<súper>/<id> de la página base → { store, id }, o null. */
export function parseProductQuery(search) {
  const value = new URLSearchParams(search).get('p');
  const m = value?.match(/^([a-z]+)\/(.+)$/);
  if (!m || !STORE_BY_KEY[m[1]]) return null;
  return { store: m[1], id: decodeId(m[2]) };
}

/** Segmentos de la ruta antigua (/producto/<súper>/<id>/) para getStaticPaths de su redirección. */
export const productParams = (store, id) => ({ store, id: encodeId(id) });

/** /producto/<súper>/<id>/ → { store, id }, o null si no es una ficha. */
export function parseProductPath(pathname) {
  const m = pathname.match(/^\/(?:ca\/producte|producto)\/([a-z]+)\/([^/]+)\/?$/);
  if (!m || !STORE_BY_KEY[m[1]]) return null;
  return { store: m[1], id: decodeId(decodeURIComponent(m[2])) };
}

/* ───────────────────────── Columnas de ficha ───────────────────────── */

// Lo que publica cada cadena (ver MercaAppMobile/src/api/catalog.ts). Las
// columnas `_ca` se piden además en catalán, donde existen.
const DETAIL_COLS = {
  // Ficha completa y Open Food Facts: columnas del sync desde el 05-12-2026 (migración 20261205172556).
  mercadona: 'ean,category_name,ingredients,allergens,origin,manufacturer,denomination:legal_name,conservation:storage_instructions,usage:usage_instructions,nutrition,off_nutriscore,off_nova,off_additives,off_nutriments,gluten_free_label,about:about_text',
  carrefour: 'ean,category_name,ingredients,allergens,nutrition,conservation,preparation,denomination,origin,operator,promo_name,promo_text,gluten_free_label',
  dia: 'brand,ean,category_name,description,ingredients,nutrition,conservation,preparation,denomination,operator,promo_name,promo_text,gluten_free_label',
  aldi: 'brand,ean,category_name,promo_name,gluten_free_label',
  alcampo: 'brand,ean,category_name,description,ingredients,nutrition,conservation,preparation,denomination,operator,origin,promo_name,promo_text,gluten_free_label',
  consum: 'brand,ean,category_name,gluten_free_label',
  eroski: 'brand,ean,category_name,ingredients,nutrition,conservation,manufacturer,promo_name,promo_text,gluten_free_label',
  esclat: 'brand,ean,category_name,product_info,supplier_name,ingredients,nutrition,promo_name,promo_text,gluten_free_label',
  bonarea: 'ean,category_name,description,ingredients,allergens,nutrition,conservation,denomination,origin,operator,gluten_free_label',
  sorli: 'brand,ean,category_name,nutri_score,promo_name,promo_text,gluten_free_label',
  caprabo: 'brand,ean,category_name,ingredients,nutrition,conservation,manufacturer,promo_name,promo_text,gluten_free_label',
  condis: 'brand,ean,category_name,ingredients,nutrition,conservation,manufacturer,promo_name,promo_text,gluten_free_label',
  ametller: 'brand,ean,category_name,ingredients,nutrition,conservation,origin,promo_name,promo_text,gluten_free_label',
  plusfresc: 'brand,category_name,description,ingredients,allergens,nutrition,conservation,promo_name,gluten_free_label',
  gadis: 'brand,category_name,promo_name,promo_text,gluten_free_label',
  froiz: 'brand,category_name,promo_name,promo_text,gluten_free_label',
  ahorramas: 'brand,category_name,promo_name,promo_text,gluten_free_label',
  hiperdino: 'brand,ean,category_name,gluten_free_label',
  eljamon: 'brand,ean,category_name,description,ingredients,allergens,nutrition,conservation,promo_name,promo_text,gluten_free_label',
  bm: 'brand,ean,category_name,ingredients,allergens,nutrition,conservation,promo_name,promo_text,gluten_free_label',
  lidl: 'brand,ean,category_name,promo_name,promo_text,gluten_free_label',
  // promo_name de Hiperber es siempre «OFERTA»: la oferta se explica con promo_text.
  hiperber: 'brand,ean,category_name,ingredients,allergens,nutrition,conservation,promo_text,gluten_free_label',
};

// Enlace a la ficha en la web de la cadena: columna que lo guarda y cómo se
// completa. Comprobado a mano (2026-11-09) que cada patrón abre el producto.
// Ahorramás y el resto no guardan la dirección del producto: sin enlace.
const STORE_URL_COL = {
  mercadona: 'raw->>share_url', carrefour: 'raw->>url', dia: 'raw->>url', condis: 'raw->>url',
  ametller: 'raw->>slugUrl', bonarea: 'raw->>urlFriendly', hiperdino: 'raw->>url_key',
  gadis: 'raw->>slug', froiz: 'raw->>slug', aldi: 'raw->>productSlug',
  bm: 'product_url', eljamon: 'product_url', hiperber: 'product_url',
};

const STORE_URL = {
  mercadona: { host: 'tienda.mercadona.es' },
  bm: { host: 'www.online.bmsupermercados.es' },
  eljamon: { host: 'www.supermercadoseljamon.com' },
  hiperber: { host: 'tienda.hiperber.com' },
  ametller: { host: 'www.ametllerorigen.com' },
  bonarea: { host: 'www.bonarea-online.com' },
  carrefour: { host: 'www.carrefour.es', build: (v) => `https://www.carrefour.es${v}` },
  dia: { host: 'www.dia.es', build: (v) => `https://www.dia.es${v}` },
  condis: { host: 'compraonline.condis.es', build: (v) => `https://compraonline.condis.es${v}` },
  hiperdino: { host: 'www.hiperdino.es', build: (v) => `https://www.hiperdino.es/c9495/${v}.html` },
  gadis: { host: 'www.gadisline.com', build: (v) => `https://www.gadisline.com/${v.replace(/^\//, '')}` },
  froiz: { host: 'supermercado.froiz.com', build: (v) => `https://supermercado.froiz.com/producto/${v}` },
  aldi: { host: 'www.aldi.es', build: (v) => `https://www.aldi.es/producto/${v}.html` },
};

/** Enlace a la ficha del producto en la web de la cadena, o null. Solo se
 *  aceptan direcciones https del dominio de esa cadena (el dato viene de fuera). */
export function storeProductUrl(store, value) {
  const rule = STORE_URL[store];
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!rule || !raw) return null;
  try {
    const url = new URL(/^https?:\/\//.test(raw) ? raw : rule.build?.(raw) ?? '');
    return url.protocol === 'https:' && url.hostname === rule.host ? url.href : null;
  } catch {
    return null;
  }
}

// Enlaces de afiliado (Awin → Carrefour). Los rellena sync-carrefour-awin.mjs con
// el aw_deep_link del feed, que se usa sin modificar (condición del programa).
const AFFILIATE_COL = { carrefour: 'affiliate_url' };
const AFFILIATE_RULE = { carrefour: { host: 'www.awin1.com', merchant: '25399' } };

/** Enlace de afiliado válido para esa cadena, o null. */
export function affiliateProductUrl(store, value) {
  const rule = AFFILIATE_RULE[store];
  if (!rule || typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === rule.host && url.searchParams.get('m') === rule.merchant ? value : null;
  } catch {
    return null;
  }
}

const CATALAN_DETAIL = {
  bonarea: ['description', 'ingredients', 'allergens', 'nutrition', 'conservation', 'denomination', 'origin', 'operator'],
  ametller: ['ingredients', 'nutrition', 'conservation', 'origin'],
  plusfresc: ['description', 'ingredients', 'allergens', 'nutrition', 'conservation', 'promo_name'],
  esclat: ['promo_name'],
  sorli: ['promo_name', 'promo_text'],
};

/** Cadenas que publican un EAN consultable (para «mismo producto en…»). */
export const EAN_STORES = Object.keys(DETAIL_COLS).filter((s) => DETAIL_COLS[s].split(',').includes('ean'));

export function detailColumns(store, lang = 'es') {
  const cols = [columnsFor(store, lang), DETAIL_COLS[store]];
  if (STORE_URL_COL[store]) cols.push(`store_url:${STORE_URL_COL[store]}`);
  if (AFFILIATE_COL[store]) cols.push(AFFILIATE_COL[store]);
  if (lang === 'ca' && CATALAN_DETAIL[store]) cols.push(CATALAN_DETAIL[store].map((c) => `${c}_ca`).join(','));
  // Sin repetidos: las columnas de oferta van también en columnsFor.
  return [...new Set(cols.join(',').split(','))].join(',');
}

/* ───────────────────────── Texto de la ficha ───────────────────────── */

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&ordm;': 'º', '&ordf;': 'ª' };

/** Texto plano: sin etiquetas HTML ni espacios sobrantes. */
export function plainText(value) {
  if (value == null) return null;
  const text = String(value)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|div)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, (e) => ENTITIES[e.toLowerCase()] ?? e)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
  return text || null;
}

/** Nutrición de Mercadona (jsonb) → líneas de texto como las demás cadenas. */
function mercadonaNutrition(value) {
  const blocks = Array.isArray(value) ? value : [];
  const lines = [];
  for (const b of blocks) {
    if (b?.per_quantity) lines.push(b.per_quantity);
    for (const n of b?.nutrients ?? []) {
      lines.push(`${n.name} ${n.amount} ${n.unit ?? ''}`.trim());
      for (const s of n.sub_nutrients?.items ?? []) lines.push(`  ${s.name} ${s.amount} ${s.unit ?? ''}`.trim());
    }
  }
  return lines.length ? lines.join('\n') : null;
}

const OFF_ROWS = [
  ['fat', 'Grasas'], ['saturated_fat', '  de las cuales saturadas'], ['carbohydrates', 'Hidratos de carbono'],
  ['sugars', '  de los cuales azúcares'], ['fiber', 'Fibra alimentaria'], ['proteins', 'Proteínas'], ['salt', 'Sal'],
];
const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

/** Tabla de Open Food Facts (jsonb por 100 g) → líneas de texto como las de las cadenas. */
function offNutrition(n) {
  if (!n || typeof n !== 'object') return null;
  const lines = [];
  const energy = [n.energy_kj != null ? `${fmt(n.energy_kj)} kJ` : null, n.energy_kcal != null ? `${fmt(n.energy_kcal)} kcal` : null].filter(Boolean);
  if (energy.length) lines.push(`Valor energético ${energy.join(' / ')}`);
  for (const [k, label] of OFF_ROWS) if (n[k] != null) lines.push(`${label} ${fmt(n[k])} g`);
  // Una sola línea (p. ej. «0 kcal») no es una tabla: no se pinta.
  return lines.length >= 2 ? ['Valores medios por 100 g', ...lines].join('\n') : null;
}

/**
 * Tabla nutricional a partir del texto de la cadena: cada línea «Nombre valor»
 * se separa en dos columnas. Lo que no encaja queda como encabezado (rows: null
 * si casi nada encaja: entonces se muestra el texto tal cual).
 */
export function nutritionTable(text) {
  if (!text) return null;
  const lines = text.split('\n').map((l) => l.replace(/^[-•·*]\s*/, '').trim()).filter(Boolean);
  const head = [];
  const rows = [];
  for (const line of lines) {
    const m = line.match(/^(.*?[^\d\s:.,(])\s*:?\s+(<?\s*\d[\d.,]*\s*(?:k?j|k?cal|g|gr|mg|µg|mcg|ml|%|kj|kcal)?\b.*)$/i);
    if (!rows.length && /^(valor(es)? medios?|valor mitj|por |per |informaci)/i.test(line)) head.push(line);
    else if (m && m[1].length <= 60) rows.push({ name: m[1].replace(/:$/, ''), value: m[2].replace(/\bGR\b/g, 'g') });
    else if (!rows.length) head.push(line);
    else rows.push({ name: line, value: '' });
  }
  if (rows.filter((r) => r.value).length < 2) return null;
  return { head: head.join(' · ') || null, rows };
}

/** Fila de cualquier cadena → ficha común (sin depender de la cadena). */
export function toDetail(store, r, cp, lang = 'es') {
  const pick = (col) => {
    const ca = lang === 'ca' ? r[`${col}_ca`] : null;
    return plainText(ca || r[col]);
  };
  const ownNutrition = store === 'mercadona' ? mercadonaNutrition(r.nutrition) : pick('nutrition');
  // Sin tabla de la cadena, la de Open Food Facts (guardada por el sync, ODbL).
  const offTable = ownNutrition ? null : offNutrition(r.off_nutriments);
  const nutrition = ownNutrition ?? offTable;
  const product = toProduct(store, r, cp, lang);
  const ctx = { productName: r.display_name, categoryName: r.category_name, ingredients: plainText(r.ingredients) };
  const estimate = ownNutrition
    ? catalogFoodIndex(store, r.nutrition, ctx)
    : offTable ? catalogFoodIndex('off', offTable, ctx) : null;
  const offIndex = storedOffFoodIndex({ grade: r.off_nutriscore, nova: r.off_nova, additives: r.off_additives, estimate });
  return {
    ...product,
    brand: plainText(r.brand),
    category: plainText(r.category_name),
    ean: r.ean ? String(r.ean).trim() : null,
    storeUrl: storeProductUrl(store, r.store_url),
    affiliateUrl: affiliateProductUrl(store, r.affiliate_url),
    // Índice alimentario: el de Open Food Facts guardado en la base de datos si
    // hay Nutri-Score; si no, el estimado con la tabla de la ficha (como la app).
    nutritionIndex: offIndex ?? estimate,
    glutenFree: r.gluten_free_label === true,
    promo: pick('promo_name'),
    // Bonpreu solo publica el texto en castellano: la oferta lo trae traducido.
    promoText: product.offer?.text || pick('promo_text'),
    nutriScore: r.nutri_score ? String(r.nutri_score).trim().toUpperCase().slice(0, 1) : (offIndex?.nutriScoreGrade ?? null),
    info: {
      description: pick('description') ?? pick('product_info'),
      denomination: pick('denomination'),
      ingredients: pick('ingredients'),
      allergens: pick('allergens'),
      nutrition,
      conservation: pick('conservation'),
      preparation: pick('preparation'),
      origin: pick('origin'),
      operator: pick('operator') ?? pick('manufacturer') ?? pick('supplier_name'),
      usage: pick('usage'),
      // Texto «Sobre este producto»: solo existe en castellano.
      about: lang === 'es' ? plainText(r.about) : null,
      // De dónde sale la tabla: la cadena o Open Food Facts (se cita la licencia).
      nutritionSource: offTable ? 'openfoodfacts' : null,
    },
  };
}

/** ¿Cuánta ficha tiene? (para elegir qué página indexar). */
export const detailScore = (d) => Object.values(d.info).filter(Boolean).length + (d.ean ? 1 : 0) + (d.image ? 1 : 0);

/* ───────────────────────────── Lecturas ───────────────────────────── */

const inList = (values) => encodeURIComponent(`(${values.map((v) => JSON.stringify(String(v))).join(',')})`);

/** Origen de las filas de una cadena (Lidl y BM tienen precio por tienda). */
async function sourceFor(store, cp, signal) {
  if (store === 'lidl') {
    const lidl = cp ? await resolveLidlStore(cp, signal).catch(() => null) : null;
    return lidl ? { table: 'lidl_product_stores', filter: `store_id=eq.${encodeURIComponent(lidl.id)}`, fallback: 'lidl_products' } : { table: 'lidl_products' };
  }
  if (store === 'bm') {
    const location = cp ? await resolveBmLocation(cp, signal).catch(() => null) : null;
    return location ? { table: 'bm_product_locations', filter: `location_id=eq.${encodeURIComponent(location)}`, fallback: 'bm_products' } : { table: 'bm_products' };
  }
  // Hiperber: fila del centro del CP (o del de referencia, sin CP).
  if (store === 'hiperber') return { table: 'hiperber_products', filter: locationFilter(store, cp ?? REFERENCE_CP.hiperber) };
  return { table: `${TABLES[store]}_products` };
}

/**
 * Ficha de un producto. `cp` = CP del visitante (precio de su zona); sin él, el
 * de referencia de la cadena. Devuelve null si no existe o está retirado.
 */
export async function fetchProductDetail(store, id, { cp = null, lang = 'es', signal } = {}) {
  if (!STORE_BY_KEY[store]) return null;
  const zone = cp ?? REFERENCE_CP[store];
  const cols = detailColumns(store, lang);
  const src = await sourceFor(store, cp, signal);
  const query = (table, extra) => rest(`${table}?select=${cols}&id=eq.${encodeURIComponent(id)}&published=eq.true${extra ? `&${extra}` : ''}&limit=1`, { signal });
  let rows = await query(src.table, src.filter);
  // Fuera del surtido de la tienda del CP: ficha de la cadena (precio de referencia).
  const outOfAssortment = !rows?.length && !!src.fallback;
  if (outOfAssortment) rows = await query(src.fallback);
  if (!rows?.length) return null;
  const detail = toDetail(store, rows[0], zone, lang);
  // `reference`: Lidl y BM ponen precio por tienda; este no es el de la del CP.
  const reference = !!cp && (store === 'lidl' || store === 'bm') && (outOfAssortment || !src.fallback);
  return valid(detail) ? { ...detail, reference } : null;
}

/** Variantes del mismo EAN tal como lo guardan las cadenas (con o sin ceros). */
export function eanVariants(ean) {
  const digits = String(ean ?? '').replace(/\D/g, '');
  if (digits.length < 8) return [];
  const bare = digits.replace(/^0+/, '');
  return [...new Set([bare, bare.padStart(13, '0'), bare.padStart(14, '0'), digits])];
}

/**
 * El mismo producto (mismo EAN) en otras cadenas de `stores`, el más barato de
 * cada una. Llama a `onStore` según responde cada cadena.
 */
export async function findSameEan(product, { cp = null, stores, lang = 'es', signal }) {
  const variants = eanVariants(product.ean);
  if (!variants.length) return [];
  const others = stores.filter((s) => s !== product.store && EAN_STORES.includes(s));
  const settled = await Promise.allSettled(others.map(async (store) => {
    const src = await sourceFor(store, cp, signal);
    const filter = [`ean=in.${inList(variants)}`, 'published=eq.true', src.filter].filter(Boolean).join('&');
    const rows = await rest(`${src.table}?select=${columnsFor(store, lang)},ean&${filter}&limit=5`, { signal });
    return rows.map((r) => toProduct(store, r, cp ?? REFERENCE_CP[store], lang)).filter(valid)
      .sort((a, b) => a.price - b.price)[0] ?? null;
  }));
  return settled.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value).sort((a, b) => a.price - b.price);
}

/**
 * Último cambio de precio que guardan los syncs (lib/bajadas.js), para la
 * ficha que se pinta en el navegador: { known, change } (change: { was, at } o
 * null). `known` es false si la cadena no guarda historial o no se pudo leer:
 * entonces la ficha no dice «sin cambios».
 */
export async function fetchPriceChange(store, id, { signal } = {}) {
  if (!hasDrops(store)) return { known: false, change: null };
  // BM: historial por ubicación, en la de referencia (la de la ficha sin CP).
  if (store === 'bm') {
    try {
      const location = await resolveBmLocation(REFERENCE_CP.bm, signal);
      if (!location) return { known: false, change: null };
      const c = (await lastLocationChanges('bm', location, { productId: id, signal })).get(String(id));
      return { known: true, change: c ?? null };
    } catch {
      return { known: false, change: null };
    }
  }
  const table = store === 'lidl' ? 'lidl_products' : store === 'bm' ? 'bm_products' : `${TABLES[store]}_products`;
  try {
    const rows = await rest(`${table}?select=unit_price,${DROP_COLS}&id=eq.${encodeURIComponent(id)}&limit=1`, { signal });
    const r = rows?.[0];
    if (!r) return { known: false, change: null };
    const was = Number(r.prev_unit_price);
    return { known: true, change: was > 0 && r.price_changed_at ? { was, at: String(r.price_changed_at), now: Number(r.unit_price) } : null };
  } catch {
    return { known: false, change: null };
  }
}
