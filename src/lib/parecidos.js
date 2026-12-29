// Emparejado de productos PARECIDOS entre cadenas (mismo tipo, otra marca).
// Una sola regla para las dos comparaciones de la ficha: la que se genera al
// compilar (productoSeo.js) y la del código postal del visitante (findSimilar).
// Si cada una usa la suya, al poner el código postal salen otros productos.

import { BRAND_COLUMN, isSimilar, keyWords, nameTokens, searchStore, variantsOf } from './comparadorApi.js';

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
export function plainBrand(s) {
  return (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[®™]/g, '').replace(/\s+/g, ' ').trim();
}
export const ownBrandOf = (store, name, brand) => {
  const text = BRAND_COLUMN.has(store) ? plainBrand(brand) : name;
  return text ? OWN_BRANDS[store]?.find(([, re]) => re.test(text))?.[0] ?? null : null;
};

// Precio por unidad fuera de ×3 o ÷3 del producto: emparejado dudoso (otro
// formato, un aparato frente a su recambio, un dato mal guardado…).
const PPU_RATIO = 3;

// 3 palabras clave, sin las submarcas de la cadena (con 2, «chocolate con leche
// para postres» se emparejaba con natillas de chocolate con leche), y estas
// variantes deben coincidir en los dos sentidos (salchichas de cerdo ≠ de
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

/**
 * ¿El candidato es otra cosa que solo menciona el producto? «Postre de tarta de
 * chocolate con leche» lleva todas las palabras de «chocolate con leche para
 * postres», pero empieza por una clave secundaria («postre») y sigue con algo
 * ajeno («tarta»). «Maria Dorada Galletas» o «Ifa Eliges yogur…» sí valen.
 */
function otherHead(name, keys) {
  const [first, second = ''] = keyWords(name, 2);
  const isKey = (w, list) => list.some((k) => w.startsWith(k));
  return !!first && !isKey(first, [keys[0]]) && isKey(first, keys.slice(1)) && !isKey(second, keys);
}

/**
 * Regla de parecido para `p`: { keys, matches(candidato) }. Con `keys` propias
 * (otra selección de palabras) se aplica la misma regla a esas palabras.
 */
export function similarRule(p, keys = strictKeys(p.name, p.store)) {
  const variants = variantsOf(p.name);
  const strict = strictVariants(p.name);
  return {
    keys,
    matches(c) {
      if (p.ppu != null && c.ppu != null && p.unit === c.unit) {
        const ratio = c.ppu / p.ppu;
        if (!(ratio >= 1 / PPU_RATIO && ratio <= PPU_RATIO)) return false;
      }
      return isSimilar(p, c, keys, variants) && strictVariants(c.name) === strict && !otherHead(c.name, keys);
    },
  };
}

/** Orden del ranking: por precio por unidad y, a igualdad, por precio. */
export const byUnitPrice = (a, b) => (a.ppu ?? Infinity) - (b.ppu ?? Infinity) || a.price - b.price;

/**
 * Palabras clave sin la marca, para los productos de fabricante: «Leche entera
 * Pascual» se compara con cualquier leche entera. Donde la cadena no guarda la
 * marca (Mercadona, Carrefour) se toma por marca la mayúscula en mitad del nombre.
 */
function keysWithoutBrand(p) {
  if (ownBrandOf(p.store, p.name, p.brand)) return strictKeys(p.name, p.store);
  const brand = new Set(p.brand
    ? nameTokens(p.brand)
    : BRAND_COLUMN.has(p.store) ? [] : p.name.split(/\s+/).slice(1).filter((w) => /^[A-ZÁÉÍÓÚÑ]/.test(w)).flatMap(nameTokens));
  const all = keyWords(p.name, 12).filter((k) => k !== 'sin');
  const keys = all.filter((k) => !brand.has(k)).slice(0, STRICT_KEYS).map(singular);
  // Si la marca es el propio nombre («Coca-Cola zero») se queda; y con una sola
  // palabra («galletas») valdría cualquier cosa.
  return keys.length >= 2 && !brand.has(all[0]) ? keys : strictKeys(p.name, p.store);
}

/**
 * Para cada súper de la zona, la opción más barata (por kg/l/ud) del mismo
 * tipo de producto. En el súper del producto elegido se mantiene el elegido.
 */
export async function findSimilar(product, { cp, stores, signal, lang = 'es' }) {
  const { keys, matches } = similarRule(product, keysWithoutBrand(product));
  if (!keys.length) return { keys, rows: [product], failed: [] };
  const query = keys.join(' ');
  const others = stores.filter((s) => s !== product.store);

  const settled = await Promise.allSettled(others.map((s) => searchStore(s, query, cp, { limit: 40, signal, lang, queryLang: 'es' })));
  if (signal?.aborted) return null;

  const rows = [product];
  const failed = [];
  settled.forEach((r, i) => {
    if (r.status === 'rejected') { failed.push(others[i]); return; }
    const best = r.value.filter(matches).sort(byUnitPrice)[0];
    if (best) rows.push(best);
  });

  const cmp = (a, b) => (a.ppu != null && b.ppu != null ? a.ppu - b.ppu : a.price - b.price);
  return { keys, rows: rows.sort(cmp), failed };
}
