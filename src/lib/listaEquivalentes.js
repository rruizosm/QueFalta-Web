// Lista de la compra de la web: el producto equivalente en otra cadena.
// Orden de preferencia:
//   1. el mismo producto (mismo código de barras);
//   2. el más parecido por nombre y formato; entre los igual de parecidos, el
//      que sale más barato para la misma cantidad.
// Siempre se propone uno si hay algo del mismo tipo, aunque salga más caro.

import { REFERENCE_CP, STORE_BY_KEY, storesForPostalCode } from '../data/comparadorZonas.js';
import { keyWords, nameTokens, searchStore, variantsOf } from './comparadorApi.js';
import { findSameEan } from './productoApi.js';

// Cadenas del bloque «Tu compra en otros supermercados»: las cuatro de toda
// España y, según la provincia del código postal, la más implantada de las demás.
// No salen todas las de la zona (en Cataluña son 15): cada una son varias
// consultas por producto.
const NATIONAL = ['mercadona', 'carrefour', 'dia', 'lidl'];
// Provincia → cadena local. Es la que más tiendas tiene allí según la tabla
// `stores` (27-12-2026). Excepción: en Barcelona, Girona y Tarragona, Esclat.
const LOCAL_BY_PROVINCE = Object.fromEntries(Object.entries({
  esclat: '08 17 43',
  plusfresc: '25',
  consum: '02 03 04 12 13 16 18 23 30 46',
  eljamon: '11 14 21 41',
  ahorramas: '19 28 45',
  eroski: '01 07 15 20 24 26 31 32 40 48',
  bm: '39',
  gadis: '27 47',
  froiz: '36 49',
  bonarea: '22 44',
  hiperdino: '35 38',
  alcampo: '05 09 33 34 37 42 50',
  aldi: '06 10 29 52',
}).flatMap(([store, provinces]) => provinces.split(' ').map((p) => [p, store])));
// Dia no tiene tiendas en Canarias; allí entra Aldi en su lugar.
const CANARY = ['mercadona', 'carrefour', 'lidl', 'aldi'];
// Sin código postal no se sabe la zona.
const DEFAULT_STORES = [...NATIONAL, 'esclat'];

const LABELS = { esclat: 'Esclat' };
export const listaLabel = (key) => LABELS[key] ?? STORE_BY_KEY[key]?.name ?? key;

/** Cadenas con las que se compara la lista en un código postal, en orden: [{ key, label }]. */
export function listaStores(cp) {
  let keys = DEFAULT_STORES;
  if (cp) {
    const province = cp.slice(0, 2);
    const local = LOCAL_BY_PROVINCE[province];
    keys = [...(province === '35' || province === '38' ? CANARY : NATIONAL), ...(local ? [local] : [])];
  }
  return keys.map((key) => ({ key, label: listaLabel(key) }));
}

/** CP con el que se consulta una cadena: el del visitante si opera allí; si no, el de referencia. */
export function cpFor(store, cp) {
  return cp && storesForPostalCode(cp).some((s) => s.key === store) ? cp : REFERENCE_CP[store];
}

/* ───────────────────────── Parecido por nombre ───────────────────────── */

/** Singular aproximado, para que «macarrón» y «macarrones» sean la misma palabra. */
const stem = (w) => (w.length > 5 && w.endsWith('es') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);

// Además de VARIANTS del comparador: palabras que cambian el producto.
const KINDS = new Set(`
cerdo pollo pavo ternera vacuno cordero conejo iberico serrano york atun salmon merluza bacalao gamba gambas
langostino langostinos gouda manchego emmental edam cheddar mozzarella brie fundido rallado curado semicurado tierno
blanco negro leche relleno rellenas rellenos orujo entera gas infantil bebe perro gato juguete dinosaurio sorpresa molido humeda humedo semihumeda snack ultracongelado ultracongelada
`.trim().split(/\s+/));
// Diferencias que a menudo solo son una etiqueta: pesan menos que «sin lactosa».
const SOFT = new Set(['sin_gluten', 'ultracongelado', 'ultracongelada', 'azucar'].map(stem));
// Y estas pesan más: con ellas es otro producto (aceite de orujo ≠ de oliva).
const HARD = new Set(['orujo', 'perro', 'gato', 'infantil', 'bebe', 'juguete']);
const GENERIC = new Set(['refresco', 'bebida']);
const GLUE = new Set(['sin', 'con', 'de', 'del', 'la', 'las', 'el', 'los', 'al', 'a', 'en', 'y', 'para']);

const sameWord = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));

// Cada cadena llama de una forma al pienso: «comida perro», «alimento para perro»…
const PET = /\b(perros?|gatos?)\b/i;
const petFood = (name) => (PET.test(name) ? name.replace(/\b(comida|alimento|croquetas)\b(?! húmed)/i, 'Pienso').replace(/\bperros\b/i, 'perro').replace(/\bgatos\b/i, 'gato') : name);

/** Nombre → { head: palabras que dicen qué es, words: todas las útiles, kinds: las que lo cambian }. */
function profile(name) {
  name = petFood(name);
  const raw = nameTokens(name);
  const without = new Set(); // «sin lactosa», «sin alcohol»…
  raw.forEach((w, i) => {
    if (w !== 'sin') return;
    const next = raw.slice(i + 1).find((t) => !GLUE.has(t));
    if (next) without.add(next);
  });
  const words = keyWords(name, 12).filter((w) => w !== 'sin').map((w) => (without.has(w) ? `sin_${w}` : w));
  const kinds = new Set([
    ...variantsOf(name).filter((v) => !without.has(v)),
    ...raw.filter((w) => KINDS.has(w) && !without.has(w)),
    ...[...without].map((w) => `sin_${w}`),
  ].map(stem));
  const all = [...new Set(words.map(stem))];
  // «Refresco Coca-Cola» y «Coca-Cola» son lo mismo: la palabra genérica sobra.
  const list = all.length > 1 && GENERIC.has(all[0]) ? all.slice(1) : all;
  return { head: list.filter((w) => !w.startsWith('sin_')).slice(0, 2), words: list, all: [...raw.map(stem), ...list], kinds };
}

/** Parecido de 0 a 1 entre dos nombres; 0 si no son el mismo tipo de producto. */
export function similarity(source, candidate) {
  const a = profile(source);
  const b = profile(candidate);
  if (!a.head.length || !b.words.length) return 0;
  const has = (list, w) => list.some((x) => sameWord(x, w));
  // La palabra que dice qué es («leche») abre también el nombre del candidato, o
  // casi («café con leche» no es leche). La segunda («entera») cuenta mucho.
  // Bonpreu y otras anteponen la marca («COCA-COLA Refresco de cola…»): `all` la conserva.
  const at = sameWord(b.all[0], a.head[0]) ? 0 : b.words.slice(0, 2).findIndex((w) => sameWord(w, a.head[0]));
  if (at < 0) return 0;
  const missing = a.head[1] && !has(b.all, a.head[1]) ? 0.15 : 0;
  const recall = a.words.filter((w) => has(b.all, w)).length / a.words.length;
  const precision = b.words.filter((w) => has(a.words, w)).length / b.words.length;
  const clash = [...[...a.kinds].filter((k) => !b.kinds.has(k)), ...[...b.kinds].filter((k) => !a.kinds.has(k))]
    .reduce((sum, k) => sum + (SOFT.has(k) ? 0.1 : HARD.has(k) ? 0.6 : 0.3), 0);
  return Math.max(0, 0.6 * recall + 0.4 * precision - clash - missing - at * 0.25);
}

/* ───────────────────────── Formato y coste ───────────────────────── */

/** Cantidad que se compra (kg, l o unidades), deducida del precio por unidad. */
const quantityOf = (p) => (p.ppu > 0 && p.price > 0 ? p.price / p.ppu : null);

/** Fruta, verdura, carne… por piezas o al peso: se paga lo que pesa. */
const isLoose = (p) => p.unit === 'kg' && /\b(pieza|granel|unidad aprox)/i.test(p.format ?? '');

const MAX_PACKS = 12;

/**
 * Lo que costaría comprar en la otra cadena la misma cantidad que `source`:
 * { cost, packs, approx, gap }. `packs`: envases necesarios (una leche de 6 l
 * son 6 de 1 l). `gap`: cuánto se aleja la cantidad (0 = igual). null = no se
 * puede comparar (uno va por kilos y el otro por litros).
 */
export function costFor(source, candidate) {
  const want = quantityOf(source);
  const pack = quantityOf(candidate);
  if (source.unit && candidate.unit && source.unit !== candidate.unit) {
    // Una pieza suelta contra «1 ud.» de la otra cadena.
    if (isLoose(source) && candidate.unit === 'ud' && pack != null && pack <= 1.05) return { cost: candidate.price, packs: 1, approx: false, gap: 0.2 };
    return null;
  }
  // Sin cantidad conocida («Huevos, paquete»), un precio parecido suele ser el mismo tamaño.
  if (want == null || pack == null) {
    return { cost: candidate.price, packs: 1, approx: false, gap: (pack == null ? 0.6 : 0.2) + Math.abs(Math.log(candidate.price / source.price)) };
  }
  if (isLoose(source)) return { cost: Math.round(candidate.ppu * want * 100) / 100, packs: 1, approx: true, gap: 0 };
  const packs = Math.min(MAX_PACKS, Math.max(1, Math.round(want / pack)));
  return { cost: Math.round(candidate.price * packs * 100) / 100, packs, approx: false, gap: Math.abs(Math.log(want / (packs * pack))) + (packs > 1 ? 0.1 : 0) };
}

const MIN_SIMILARITY = 0.12;
// Diferencia de puntuación por debajo de la cual dos candidatos se dan por
// igual de parecidos: entre ellos gana el más barato.
const TIE = 0.12;

/** El mejor equivalente de `source` entre `candidates`, o null. */
export function pickEquivalent(source, candidates) {
  const scored = [];
  for (const c of candidates) {
    const sim = similarity(source.name, c.name);
    if (sim < MIN_SIMILARITY) continue;
    const buy = costFor(source, c);
    if (!buy) continue;
    // Un precio por kilo, litro o unidad 4 veces mayor o menor: es otra cosa.
    const ratio = source.ppu && c.ppu && source.unit === c.unit ? c.ppu / source.ppu : 1;
    if (ratio > 4 || ratio < 0.25) continue;
    scored.push({ product: c, sim, ...buy, score: sim - 0.3 * Math.min(buy.gap, 2) });
  }
  if (!scored.length) return null;
  const top = Math.max(...scored.map((s) => s.score));
  return scored.filter((s) => s.score >= top - TIE).sort((a, b) => a.cost - b.cost || b.score - a.score)[0];
}

/* ───────────────────────────── Búsqueda ───────────────────────────── */

const light = ({ product: p, cost, packs, approx }, same) => ({
  id: p.id, store: p.store, name: p.label, format: p.format, image: p.image, price: p.price, cost, packs, approx, same,
});

async function searchEquivalent(source, store, cp, { lang, signal }) {
  const zone = cpFor(store, cp);
  // «sin» sola no busca nada útil; el resto, las mismas palabras que el comparador.
  const keys = keyWords(source.name, 4).filter((w) => w !== 'sin');
  // De más a menos concreto: se para en cuanto aparece algo parecido.
  const pet = /\bPienso\b/i.test(petFood(source.name)) && source.name.match(PET)?.[0].replace(/s$/i, '');
  const queries = pet
    ? [`${pet} adulto`, pet]
    : [...new Set([keys.slice(0, 3), keys.slice(0, 2), keys.slice(0, 1)].map((k) => k.join(' ')))].filter(Boolean);
  const seen = new Map();
  for (const query of queries) {
    const found = await searchStore(store, query, zone, { limit: 30, signal, lang, queryLang: 'es' });
    for (const p of found) seen.set(p.uid, p);
    const best = pickEquivalent(source, [...seen.values()]);
    // Con pocos resultados la búsqueda concreta puede dejar fuera el barato.
    if (best && (found.length >= 5 || query === queries.at(-1))) return best;
  }
  return pickEquivalent(source, [...seen.values()]);
}

/**
 * Equivalentes de `product` (ficha completa, con `ean`) en las cadenas de
 * listaStores(cp), salvo la suya: { [cadena]: equivalente | null }. Una cadena que
 * no responde no aparece en el resultado (se reintenta en la próxima visita).
 */
export async function findEquivalents(product, { cp = null, lang = 'es', signal } = {}) {
  const stores = listaStores(cp).map((s) => s.key).filter((s) => s !== product.store);
  const result = {};
  const settled = await Promise.allSettled(stores.map(async (store) => {
    const [same] = await findSameEan(product, { cp: cpFor(store, cp), stores: [store], lang, signal });
    if (same) return { store, match: light({ product: same, ...(costFor(product, same) ?? { cost: same.price, packs: 1, approx: false }) }, true) };
    const best = await searchEquivalent(product, store, cp, { lang, signal });
    return { store, match: best ? light(best, false) : null };
  }));
  for (const r of settled) if (r.status === 'fulfilled') result[r.value.store] = r.value.match;
  return result;
}
