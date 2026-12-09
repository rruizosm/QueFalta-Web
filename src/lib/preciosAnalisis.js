// Apartados de /precios/<producto>/ calculados con TODOS los productos que
// encajan en cada cadena (p.items, ver preciosSeo.js): cadena a cadena,
// formatos, marcas, ofertas y la evolución oficial del IPC (INE). Todo sale de
// los datos de la compilación: si un apartado no tiene datos suficientes,
// devuelve null y la página no lo pinta.

import { STORE_BY_KEY } from '../data/comparadorZonas.js';
import { PRECIOS_INE } from '../data/preciosIne.js';
import { BRAND_COLUMN, norm, parseQuantity } from './comparadorApi.js';
import { getSerie, getSerieIne } from './macro.js';
import { ownBrandOf } from './productoSeo.js';

export const storeName = (key) => STORE_BY_KEY[key]?.name ?? key;

/** «A», «A y B», «A, B y C». */
export const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] ?? '');

const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Sin repetidos: hay cadenas con el mismo producto publicado varias veces. */
export function unique(items) {
  const seen = new Set();
  return items.filter((i) => {
    const key = `${i.store}|${norm(i.name)}|${i.price}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/* ───────────────────────────── Marcas ───────────────────────────── */

// Palabras que se quedan en mayúsculas al pasar «LOS FRESQUITOS» a «Los Fresquitos».
const SMALL = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'al']);
function titleCase(brand) {
  const b = brand.replace(/[®™]/g, '').trim();
  if (b !== b.toUpperCase()) return b;
  return b.toLowerCase().split(/\s+/).map((w, i) => {
    if (!/[aeiouáéíóú]/.test(w)) return w.toUpperCase();
    if (i > 0 && SMALL.has(w)) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join(' ');
}

/**
 * Marca de un producto: { label, own } o null si no la sabemos. Mercadona y
 * Carrefour no publican la marca: solo se reconoce su marca propia por el nombre.
 */
export function marcaDe(item) {
  const own = ownBrandOf(item.store, item.name, item.brand);
  if (own) return { label: own, own: true };
  if (BRAND_COLUMN.has(item.store) && item.brand) return { label: titleCase(item.brand), own: false };
  return null;
}

/* ─────────────────────────── Cadena a cadena ─────────────────────────── */

/** Una entrada por cadena de la tabla, en el mismo orden. */
export function porCadena(p) {
  const items = unique(p.items);
  return p.rows.map((row) => {
    const list = items.filter((i) => i.store === row.store);
    const pack = [...list].sort((a, b) => a.price - b.price || a.ppu - b.ppu)[0];
    const own = list.find((i) => marcaDe(i)?.own);
    return {
      store: row.store,
      name: storeName(row.store),
      count: list.length,
      best: list[0],
      pack: pack !== list[0] ? pack : null,
      median: list.length >= 3 ? median(list.map((i) => i.ppu)) : null,
      offers: list.filter((i) => i.offer).length,
      vsBest: Math.round((list[0].ppu / p.best.ppu - 1) * 100),
      own: own ? { item: own, label: marcaDe(own).label } : null,
    };
  });
}

/* ───────────────────────────── Formatos ───────────────────────────── */

const num = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

/** Cantidad del envase en la unidad de la página, o null si no es fiable. */
function cantidadDe(item, unit) {
  const q = parseQuantity(`${item.format ?? ''} ${item.name}`);
  // El envase leído tiene que cuadrar con el precio por unidad de la cadena.
  if (q && q.unit === unit && Math.abs(item.price / q.qty - item.ppu) / item.ppu <= 0.25) return q.qty;
  // Si el nombre no dice el tamaño, se deduce del precio y del precio por unidad
  // (la cadena redondea el precio por unidad: se ajusta a 50 g o 50 ml si queda
  // a menos de un 3 %, si no a 5 g o 5 ml; las unidades, al entero).
  if (!(item.price > 0 && item.ppu > 0)) return null;
  const raw = item.price / item.ppu;
  if (unit === 'ud') return Math.round(raw) || null;
  const round50 = Math.round(raw * 20) / 20;
  const qty = round50 > 0 && Math.abs(raw - round50) / round50 <= 0.03 ? round50 : Math.round(raw * 200) / 200;
  return qty > 0 ? qty : null;
}

function etiquetaFormato(qty, unit) {
  if (unit === 'ud') return `${num.format(qty)} ud`;
  if (unit === 'kg') return qty < 1 ? `${num.format(Math.round(qty * 1000))} g` : `${num.format(qty)} kg`;
  return qty < 1 ? `${num.format(Math.round(qty * 1000))} ml` : `${num.format(qty)} l`;
}

/** Formatos (tamaños de envase) del más barato por unidad al más caro. Mínimo 2. */
export function formatos(p) {
  const groups = new Map();
  for (const i of unique(p.items)) {
    const qty = cantidadDe(i, p.unit);
    if (qty == null) continue;
    const key = p.unit === 'ud' ? Math.round(qty) : Math.round(qty * 1000);
    const g = groups.get(key) ?? { qty: p.unit === 'ud' ? Math.round(qty) : qty, items: [] };
    g.items.push(i);
    groups.set(key, g);
  }
  const out = [...groups.values()]
    .map((g) => ({ qty: g.qty, label: etiquetaFormato(g.qty, p.unit), count: g.items.length, best: g.items[0], stores: new Set(g.items.map((i) => i.store)).size }))
    .sort((a, b) => a.best.ppu - b.best.ppu || a.qty - b.qty);
  if (out.length < 2) return null;
  const bySize = [...out].sort((a, b) => a.qty - b.qty);
  return { list: out, smallest: bySize[0], largest: bySize.at(-1) };
}

/* ───────────────────────────── Marcas ───────────────────────────── */

/** Marca propia frente a marca de fabricante y ranking de marcas. */
export function marcas(p) {
  const known = unique(p.items).map((i) => ({ i, m: marcaDe(i) })).filter((x) => x.m);
  const groups = new Map();
  for (const { i, m } of known) {
    const g = groups.get(m.label) ?? { label: m.label, own: m.own, best: i, count: 0, stores: new Set() };
    g.count += 1;
    g.stores.add(i.store);
    if (i.ppu < g.best.ppu) g.best = i;
    groups.set(m.label, g);
  }
  const ranking = [...groups.values()].sort((a, b) => a.best.ppu - b.best.ppu);
  const ownBest = known.find((x) => x.m.own);
  const brandBest = known.find((x) => !x.m.own);
  if (ranking.length < 3 || !ownBest || !brandBest) return null;
  // Cadenas de la tabla de las que no sabemos la marca de cada producto.
  const unknownStores = p.rows.map((r) => r.store).filter((s) => !BRAND_COLUMN.has(s));
  return {
    ranking: ranking.slice(0, 10),
    total: ranking.length,
    ownCount: ranking.filter((g) => g.own).length,
    ownBest: { item: ownBest.i, label: ownBest.m.label },
    brandBest: { item: brandBest.i, label: brandBest.m.label },
    // Positivo: la marca de fabricante más barata cuesta X % más que la propia más barata.
    diffPct: Math.round((brandBest.i.ppu / ownBest.i.ppu - 1) * 100),
    unknownStores: unknownStores.map(storeName),
  };
}

/* ───────────────────────────── Ofertas ───────────────────────────── */

export function ofertas(p, max = 8) {
  const list = unique(p.items).filter((i) => i.offer);
  return list.length ? { total: list.length, list: list.slice(0, max), stores: [...new Set(list.map((i) => storeName(i.store)))] } : null;
}

/** Los más baratos por unidad de todas las cadenas (puede repetir cadena). */
export const masBaratos = (p, max = 10) => unique(p.items).slice(0, max);

/* ──────────────────────── Evolución (IPC del INE) ──────────────────────── */

/**
 * Variación anual del IPC de la subclase del producto (últimos 24 meses) y la
 * de alimentos y bebidas del mismo mes, para dar contexto. null sin serie.
 */
export async function evolucion(slug) {
  const meta = PRECIOS_INE[slug];
  if (!meta) return null;
  const [puntos, alimentos] = await Promise.all([getSerieIne(meta.codigo), getSerie('ipc_alimentos')]);
  if (!puntos?.length) return null;
  const ult = puntos.at(-1);
  const recientes = puntos.slice(-24);
  const max = recientes.reduce((a, b) => (b.v > a.v ? b : a));
  const min = recientes.reduce((a, b) => (b.v < a.v ? b : a));
  const hace12 = puntos.find((x) => x.t === `${Number(ult.t.slice(0, 4)) - 1}${ult.t.slice(4)}`) ?? null;
  return {
    ...meta,
    puntos: recientes,
    ultimo: ult,
    hace12,
    max,
    min,
    alimentos: alimentos?.puntos?.find((x) => x.t === ult.t)?.v ?? null,
    url: `https://www.ine.es/jaxiT3/Tabla.htm?t=76128`,
  };
}
