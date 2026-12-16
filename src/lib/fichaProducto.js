// Textos y datos de la ficha de producto generada (/supermercados/<cadena>/p/<slug>/),
// rediseño F1 del 01-12-2026 (docs/PROPUESTA-FICHA-PRODUCTO.md).
//
// Todo sale de los datos del catálogo: nada de texto inventado. Regla AEO: la
// ficha solo afirma lo que dicen los precios y la ficha que publica la cadena.

import { REFERENCE_CP, REGION_NAMES, STORE_BY_KEY, regionFromPostalCode } from '../data/comparadorZonas.js';
import { nutritionTable } from './productoApi.js';
import { REGIONAL_STORES } from './comparadorApi.js';
import { euro } from './preciosFormato.js';
import { REGION_NAMES_CA } from '../components/comparador/i18n.jsx';
import { textos } from './fichaTextos.js';

const UNIT_SHORT = { l: 'l', kg: 'kg', ud: 'ud' };
export const ppuOf = (p) => (p?.ppu != null && p.unit ? `${euro(p.ppu)}/${UNIT_SHORT[p.unit] ?? p.unit}` : null);
export const storeName = (store) => STORE_BY_KEY[store]?.name ?? store;
const joinNames = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} y ${list.at(-1)}` : (list[0] ?? ''));
const trimLabel = (s) => (s ?? '').replace(/[.\s]+$/, '').replace(/\s+/g, ' ').trim();

/* ───────────────────────────── Nombre ───────────────────────────── */

const LETTERS = /[a-záéíóúüñàèòïç]/i;
const isUpper = (w) => w === w.toUpperCase() && w !== w.toLowerCase();
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plain = (s) => (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Marca bien escrita: «HACENDADO» → «Hacendado»; siglas cortas («BM») se quedan. */
export function prettyBrand(brand) {
  const b = trimLabel(brand);
  if (!b) return null;
  if (isUpper(b) && b.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').length >= 4) {
    return b.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase());
  }
  return b;
}

/**
 * Capitalización de frase para nombres TODO EN MAYÚSCULAS o En Mayúscula Cada
 * Palabra («70% Alcohol de Limpieza Perfumado Bosque Verde» → «70% alcohol de
 * limpieza perfumado Bosque Verde»). Las palabras de la marca conservan su forma.
 * Un nombre ya en caja normal no se toca.
 */
export function sentenceCase(label, brand) {
  const words = label.split(' ');
  const lettered = words.filter((w) => LETTERS.test(w) && w.replace(/[^\p{L}]/gu, '').length >= 3);
  if (lettered.length < 2) return label;
  const allCaps = isUpper(label);
  const brandWords = new Set(plain(brand).split(/\s+/).filter(Boolean));
  const titled = lettered.filter((w) => !brandWords.has(plain(w)) && /^\p{Lu}/u.test(w)).length;
  const body = lettered.filter((w) => !brandWords.has(plain(w))).length;
  const titleCase = !allCaps && body >= 3 && titled / body >= 0.7;
  if (!allCaps && !titleCase) return label;
  const brandForms = new Map((brand ?? '').split(/\s+/).filter(Boolean).map((w) => [plain(w), w]));
  const out = words.map((w) => {
    const key = plain(w);
    if (brandForms.has(key)) return brandForms.get(key);
    // Siglas dentro de un nombre en caja de título («UHT», «BIO», «XL»): se respetan.
    if (!allCaps && /^[A-ZÁÉÍÓÚÑ0-9]{2,4}$/.test(w) && /[A-Z]/.test(w)) return w;
    return w.toLowerCase();
  });
  const text = out.join(' ');
  const i = text.search(/\p{L}/u);
  return i < 0 ? text : text.slice(0, i) + text.charAt(i).toUpperCase() + text.slice(i + 1);
}

const QUANTITY = /\d\s*(?:x\s*\d+\s*)?(?:ml|cl|l|g|gr|kg|ud|uds|unidades|u|rollos|lavados|dosis|bolsitas|c[aá]psulas|pastillas)\b/i;

/** Tamaño del envase: el formato si trae cantidad; si no, precio ÷ precio por unidad. */
export function packSize(d) {
  const format = trimLabel(d.format);
  if (format && /\d/.test(format)) return format;
  if (!(d.price > 0) || !(d.ppu > 0) || !d.unit) return null;
  const qty = d.price / d.ppu;
  const close = (r) => Math.abs(r - qty) / qty < 0.02;
  if (d.unit === 'ud') {
    const r = Math.round(qty);
    return r >= 2 && close(r) ? `${r} ud` : null;
  }
  if (qty < 1) {
    const v = Math.round((qty * 1000) / 5) * 5;
    return v >= 10 && close(v / 1000) ? `${v} ${d.unit === 'l' ? 'ml' : 'g'}` : null;
  }
  const r = Math.round(qty * 20) / 20;
  return close(r) ? `${String(r).replace('.', ',')} ${d.unit}` : null;
}

/**
 * Nombre completo de la ficha: producto + marca + tamaño, en caja normal.
 * Marca propia: la marca va detrás («Aceite de coco virgen Hacendado 450 ml»);
 * marca de fabricante: delante si el nombre no la lleva («Mahou Maestra…»).
 */
export function productName(page, { withSize = true } = {}) {
  const d = page.detail;
  const own = page.kind === 'own';
  const brand = prettyBrand(own ? page.ownBrand : d.brand);
  let label = trimLabel(d.label);
  if (own && brand) {
    // Marca en mayúsculas al principio («BONPREU Aceite…», «MILSANI® Queso…»): se pasa al final.
    const head = label.slice(0, brand.length);
    if (head.toLowerCase() === brand.toLowerCase() && isUpper(head)) label = label.slice(brand.length).replace(/^[®™]?\s+/, '');
  }
  // Palabras en MAYÚSCULAS al principio de un nombre en caja normal: la marca
  // («HARIBO Surtido…» → «Haribo Surtido…») o, en marca propia, un prefijo de la
  // cadena que sobra («PRODUCTO ALCAMPO Callos…», «AUCHAN Huevos…»).
  const words = label.split(' ');
  let k = 0;
  while (k < words.length && isUpper(words[k]) && /\p{L}{2}/u.test(words[k])) k += 1;
  if (k > 0 && k < words.length && /\p{Ll}/u.test(words.slice(k).join(' '))) {
    const run = words.slice(0, k).join(' ');
    if (own && (plain(run).includes(plain(brand)) || /\b(auchan|producto)\b/.test(plain(run)))) {
      label = words.slice(k).join(' ').replace(/\s+producto\s+\S+$/i, (m) => (plain(m).includes(plain(brand)) ? '' : m));
    } else if (run.replace(/[^\p{L}]/gu, '').length >= 4) {
      label = `${prettyBrand(run)} ${words.slice(k).join(' ')}`;
    }
  }
  label = sentenceCase(label, brand);
  let name = label;
  if (brand && !plain(label).includes(plain(brand))) name = own ? `${label} ${brand}` : `${brand} ${label}`;
  if (withSize && !QUANTITY.test(name)) {
    const size = packSize(d);
    if (size && !plain(name).includes(plain(size))) name = `${name} ${size}`;
  }
  return capFirst(name);
}

/* ───────────────────────────── Precio ───────────────────────────── */

/** Zona del precio de referencia («Comunidad de Madrid» / «Comunitat de Madrid»). */
export const referenceRegion = (store, lang = 'es') => {
  // Sin precios por zona no hay otra que enseñar: no se nombra ninguna.
  if (!REGIONAL_STORES.has(store)) return null;
  const code = regionFromPostalCode(REFERENCE_CP[store] ?? '28013');
  return (lang === 'ca' ? REGION_NAMES_CA[code] : REGION_NAMES[code]) ?? null;
};

/** Último cambio de precio registrado por los syncs, o null. */
export function lastChange(d) {
  const c = d.change;
  if (!c || !(c.was > 0) || !c.at || Math.abs(c.was - d.price) < 0.005) return null;
  const down = d.price < c.was;
  return {
    down,
    was: c.was,
    at: c.at.slice(0, 10),
    pct: Math.max(1, Math.round(Math.abs(1 - d.price / c.was) * 100)),
  };
}

/**
 * La ficha con los datos del código postal del visitante. `zone`: { detail,
 * exact (mismo EAN en la zona), similar (ranking por nombre en la zona) }.
 * Sin el mismo EAN en la zona, la ficha compara con las alternativas parecidas.
 */
export function zonePage(page, zone) {
  const base = page.detail;
  // El historial es del precio base: no vale si en la zona se paga otro.
  const change = base.change && Math.abs(zone.detail.price - base.price) < 0.005 ? base.change : null;
  const detail = { ...zone.detail, change };
  const exact = page.kind ? [] : zone.exact;
  if (exact.length) return { ...page, detail, same: exact };
  const similar = zone.similar.filter((r) => r.store !== detail.store);
  return {
    ...page, kind: page.kind === 'own' ? 'own' : 'solo', detail, same: [],
    similar, similarStores: new Set(similar.map((r) => r.store)).size,
  };
}

/** ¿El precio que se enseña es el del código postal del visitante? */
export const isZonePrice = (d, local) => !!local && local.inZone && !d.reference && REGIONAL_STORES.has(d.store);

/** ¿Se compara con alternativas parecidas (marca propia, catálogo completo) y no por EAN? */
export const isAlt = (page) => page.kind === 'own' || page.kind === 'solo';

/** Palabra de la unidad del precio por unidad («kilo», «litre»…). */
export const unitWord = (unit, lang = 'es') => textos(lang).unit[unit] ?? unit;

/** Filas de la comparación (este producto incluido), ordenadas de más barato a más caro. */
export function compareRows(page) {
  const d = page.detail;
  const self = { ...d, self: true, same: !isAlt(page) };
  if (isAlt(page)) {
    if (!page.similar?.length || d.ppu == null) return [self];
    const rows = [self, ...(page.similar ?? []).map((r) => ({ ...r, same: false }))];
    return rows.filter((r) => r.ppu != null).sort((a, b) => a.ppu - b.ppu || a.price - b.price);
  }
  return [self, ...page.same.map((r) => ({ ...r, same: true }))].sort((a, b) => a.price - b.price || (a.self ? -1 : 1));
}

/* ─────────────── Otros formatos en la misma cadena (piloto 05-12-2026) ─────────────── */

/** Otros tamaños del mismo producto en la cadena, de más barato a más caro por unidad. */
export const formatsOf = (page) => (page.detail.ppu != null ? (page.formats ?? []).filter((f) => f.ppu != null && f.unit === page.detail.unit) : []);

/** Tamaño legible de un formato («1 kg», «270 g»), o su envase si no se puede calcular. */
export const formatSize = (f) => packSize(f) ?? trimLabel(f.format) ?? '';

/**
 * El formato que sale más barato por unidad que esta ficha, si además no hay una
 * alternativa de otra cadena más barata todavía (entonces manda la alternativa).
 */
export function cheaperFormat(page) {
  const d = page.detail;
  const f = formatsOf(page)[0];
  if (!f || !(f.ppu < d.ppu - 0.005)) return null;
  if (isAlt(page)) {
    const low = compareRows(page).find((r) => !r.self);
    if (low && low.ppu < f.ppu - 0.005) return null;
  }
  return { ...f, pct: Math.round((1 - f.ppu / d.ppu) * 100) };
}

/** Veredicto de la cabecera: { text, cheapest, href }. */
export function verdict(page, lang = 'es') {
  const T = textos(lang);
  const d = page.detail;
  const fmt = cheaperFormat(page);
  if (fmt) {
    return { cheapest: false, href: '#formatos', text: T.vFormat(storeName(page.store), formatSize(fmt), ppuOf(fmt), fmt.pct, unitWord(d.unit, lang)) };
  }
  const rows = compareRows(page);
  if (rows.length < 2) return null;
  if (isAlt(page)) {
    const low = rows.find((r) => !r.self);
    const word = unitWord(d.unit, lang);
    if (low && low.ppu < d.ppu - 0.005) {
      return { cheapest: false, text: T.vAltCheaper(storeName(low.store), ppuOf(low), Math.round((1 - low.ppu / d.ppu) * 100), word) };
    }
    return { cheapest: true, text: T.vAltBest(word, page.similarStores) };
  }
  const low = rows[0];
  if (d.price - low.price < 0.005) {
    const tied = rows.filter((r) => !r.self && Math.abs(r.price - d.price) < 0.005).map((r) => storeName(r.store));
    return { cheapest: true, text: tied.length ? T.vTied(tied) : T.vBest(rows.length) };
  }
  return { cheapest: false, text: T.vCheaper(storeName(low.store), euro(d.price - low.price), Math.round((1 - low.price / d.price) * 100)) };
}

/* ───────────────────────────── Textos ───────────────────────────── */

/** Respuesta directa (2–3 frases con datos) para buscadores y asistentes. */
export function directAnswer(page, name, updated, lang = 'es') {
  const T = textos(lang);
  const d = page.detail;
  const store = storeName(d.store);
  const parts = [T.aPrice(name, euro(d.price), store, ppuOf(d), T.date(updated))];
  const rows = compareRows(page);
  if (isAlt(page) && rows.length < 2) {
    parts.push(page.kind === 'own' ? T.aOwnAlone(store) : T.aSoloAlone());
  } else if (isAlt(page)) {
    const low = rows.find((r) => !r.self);
    const word = unitWord(d.unit, lang);
    parts.push(low && low.ppu < d.ppu - 0.005
      ? T.aAltCheaper(page.similarStores, word, trimLabel(low.label), storeName(low.store), ppuOf(low))
      : T.aAltBest(page.similarStores, word));
  } else {
    const others = page.same.map((r) => storeName(r.store));
    const low = rows[0];
    if (d.price - low.price < 0.005) {
      const tied = page.same.filter((r) => Math.abs(r.price - d.price) < 0.005).map((r) => storeName(r.store));
      parts.push(T.aSameBest(others, store, tied));
    } else {
      parts.push(T.aSameCheaper(others, storeName(low.store), euro(low.price)));
    }
  }
  const formats = formatsOf(page);
  if (formats.length) parts.push(T.aFormats(store, formats.slice(0, 3).map((f) => T.formatItem(formatSize(f), euro(f.price), ppuOf(f)))));
  const change = lastChange(d);
  if (change) parts.push(T.aChange(T.date(change.at), change.down, euro(change.was), euro(d.price)));
  return parts.join(' ');
}

/** Calorías de la tabla nutricional: { kcal, per } o null. */
export function calories(text, lang = 'es') {
  const table = nutritionTable(text);
  if (!table) return null;
  for (const r of table.rows) {
    const m = `${r.name} ${r.value}`.match(/(\d+(?:[.,]\d+)?)\s*kcal/i);
    if (m) {
      const per = `${table.head ?? ''} ${text}`.match(/(?:por|per)\s+100\s*(g|ml)\b/i);
      return { kcal: m[1].replace('.', ','), per: per ? textos(lang).per100(per[1].toLowerCase()) : null };
    }
  }
  return null;
}

const clip = (text, max = 420) => {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, t.lastIndexOf(' ', max))}…`;
};

/** Preguntas frecuentes: solo las que tienen respuesta en los datos. */
export function productFaqs(page, name, updated, lang = 'es', local = null) {
  const T = textos(lang);
  const d = page.detail;
  const store = storeName(d.store);
  const ppu = ppuOf(d);
  const word = unitWord(d.unit, lang);
  const rows = compareRows(page);
  const date = T.date(updated);
  const zoneCp = isZonePrice(d, local) ? local.cp : null;
  const region = local ? null : referenceRegion(d.store, lang);
  const faqs = [{ q: T.fqPrice(name, store), a: T.faPrice(euro(d.price), ppu, store, date, region, zoneCp) }];
  if (rows.length > 1) {
    if (isAlt(page)) {
      const low = rows.find((r) => !r.self);
      const intro = T.altIntro(page.kind === 'own', store);
      faqs.push({
        q: T.fqAlt(name),
        a: low && low.ppu < d.ppu - 0.005
          ? T.faAltCheaper(intro, word, trimLabel(low.label), storeName(low.store), ppuOf(low), ppu)
          : T.faAltBest(intro, word, ppu, page.similarStores),
      });
    } else {
      faqs.push({ q: T.fqWhere(name), a: T.faWhere(rows.map((r) => `${storeName(r.store)} ${euro(r.price)}`).join(', '), date, local?.cp) });
    }
  }
  const formats = formatsOf(page);
  if (formats.length) {
    const fmt = cheaperFormat(page) ?? (formats[0].ppu < d.ppu - 0.005 ? { ...formats[0], pct: Math.round((1 - formats[0].ppu / d.ppu) * 100) } : null);
    faqs.push({
      q: T.fqFormat(name),
      a: fmt
        ? T.faFormatYes(store, formatSize(fmt), euro(fmt.price), ppuOf(fmt), ppu, packSize(d), fmt.pct, word)
        : T.faFormatNo(store, packSize(d), ppu, word, formats.slice(0, 3).map((f) => T.formatItem(formatSize(f), euro(f.price), ppuOf(f)))),
    });
  }
  if (ppu) faqs.push({ q: T.fqPpu(word), a: T.faPpu(ppu, store, euro(d.price)) });
  const change = lastChange(d);
  if (change) {
    const args = [T.date(change.at), euro(change.was), euro(d.price), change.pct];
    faqs.push({ q: T.fqDrop(name), a: change.down ? T.faDropYes(...args) : T.faDropNo(...args) });
  }
  if (d.info.ingredients) faqs.push({ q: T.fqIngredients(name), a: T.faFrom(store, clip(d.info.ingredients)) });
  if (d.info.allergens) faqs.push({ q: T.fqAllergens, a: T.faAllergens(store, clip(d.info.allergens, 300)) });
  if (d.glutenFree) faqs.push({ q: T.fqGluten, a: T.faGluten(store) });
  const kcal = calories(d.info.nutrition, lang);
  if (kcal) faqs.push({ q: T.fqKcal(name), a: T.faKcal(kcal.kcal, kcal.per, store) });
  if (d.info.operator) faqs.push({ q: T.fqMaker(name), a: T.faMaker(store, clip(d.info.operator, 200)) });
  if (d.info.usage) faqs.push({ q: T.fqUsage(name), a: T.faUsage(store, clip(d.info.usage, 600)) });
  const ns = d.nutriScore && /^[A-E]$/.test(d.nutriScore) ? d.nutriScore : null;
  if (ns) {
    const fromOff = d.nutritionIndex?.source === 'openfoodfacts';
    faqs.push({ q: T.fqNutriScore(name), a: T.faNutriScore(ns, fromOff ? 'Open Food Facts' : store, fromOff ? d.nutritionIndex.novaGroup : null) });
  }
  return faqs;
}
