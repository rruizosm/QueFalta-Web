// Directorio de tiendas por cadena: /supermercados/<cadena>/tiendas/…
//
// Se consulta UNA vez al compilar (tablas `stores` y `store_hours`, que rellenan
// a diario los scripts MercaAppMobile/scripts/sync-*-stores.mjs y
// sync-lidl-directory.mjs; las de Carrefour son horarios generados). Se cargan todas las cadenas a la vez para decir qué
// otra hay cerca. Todo queda escrito en el HTML; el horario va fechado y el
// navegador solo marca el día de hoy. Sin datos, la compilación falla a
// propósito (como en /precios/).

import { apiConfigured, restAll, searchStore } from './comparadorApi.js';
import { REFERENCE_CP, REGION_NAMES, regionFromPostalCode } from '../data/comparadorZonas.js';
import { PRODUCTS } from '../data/preciosProductos.js';
import { PROVINCIAS } from '../data/provincias.js';
import { MUNICIPIO_ALIAS, MUNICIPIO_RENOMBRES, TIENDA_CADENAS, TIENDA_IDS } from '../data/tiendasCadenas.js';
import { esEspecial } from './tiendasFormato.js';
import { fechasSemana } from './tiendasSemana.js';
import { matches } from './preciosSeo.js';
import { slugify } from './categoriasSeo.js';

/** Una tienda de otra cadena más lejos no cuenta como «cerca». */
export const NEAR_KM = 2;
/** Radio para decir que una localidad se queda sin la cadena. */
const ALONE_KM = 3;

export const hoyMadrid = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
export const zonaTienda = (store) => /^(35|38)/.test(store.cp ?? '') ? 'Atlantic/Canary' : 'Europe/Madrid';
export const tieneCoordenadas = (store) => Number.isFinite(store.lat) && Number.isFinite(store.lon);

const SMALL = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'i', 'a', 'en', 'les', 'els']);
const ABBR = { cl: 'C/', av: 'Av.', 'cl.': 'C/', 'cr.': 'Ctra.' };
/** Números romanos de dos o más letras («Alfonso XII», «N-IV»). */
const ROMAN = /(?<![\p{L}])(ii|iii|iv|vi|vii|viii|ix|xi|xii|xiii|xiv|xv|xvi|xxiii)(?![\p{L}])/gu;

/**
 * «AV DA OZA, 134» → «Av. da Oza, 134». «01. » es un prefijo sin sentido de Dia.
 * `extra` añade los tipos de vía propios de una cadena.
 */
export function direccion(raw, extra = {}) {
  return raw.replace(/^01\.\s*/, '').toLocaleLowerCase('es').replace(ROMAN, (n) => n.toUpperCase()).split(/(\s+)/).map((w, i) => {
    if (i === 0) return extra[w] ?? ABBR[w] ?? w.charAt(0).toLocaleUpperCase('es') + w.slice(1);
    if (SMALL.has(w) || w === 'da' || w === 'do') return w;
    return w.replace(/(^|[(\-/.'’])(\p{L})/gu, (_, sep, c) => sep + c.toLocaleUpperCase('es'));
  }).join('');
}

const capital = (s) => s.charAt(0).toLocaleUpperCase('es') + s.slice(1);
const byName = (a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });

export function km(a, b) {
  if (!tieneCoordenadas(a) || !tieneCoordenadas(b)) return Infinity;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export const distancia = (d) => (d < 1 ? `${Math.max(50, Math.round(d * 20) * 50)} m` : `${d.toLocaleString('es-ES', { maximumFractionDigits: 1 })} km`);

/** Las `limit` tiendas de `list` a menos de `max` km, de la más cercana a la más lejana. */
export const cerca = (from, list, max = NEAR_KM, limit = 4) => list
  .filter((o) => tieneCoordenadas(from) && tieneCoordenadas(o) && o !== from && Math.abs(o.lat - from.lat) < 0.5 && Math.abs(o.lon - from.lon) < 0.7)
  .map((o) => ({ ...o, km: km(from, o) }))
  .filter((o) => o.km <= max)
  .sort((a, b) => a.km - b.km)
  .slice(0, limit);

/** Valor más repetido y cuántas veces. */
function mode(values) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
}

/** Horario más repetido en los días corrientes de una tienda: [abre, cierra, abre2, cierra2]. */
export function horarioHabitual(store) {
  const [top] = mode(store.hours
    .filter((d) => d[1] === 'o' && d[2] && (!d[4] || d[4] === 'WEEKLY'))
    .map((d) => JSON.stringify([d[2], d[3], d[5], d[6]])));
  return top ? JSON.parse(top) : null;
}

/** Horario más repetido y apertura del próximo domingo de un grupo de tiendas. */
export function resumenHorario(stores, sunday) {
  const usual = stores.map(horarioHabitual).filter(Boolean).map((u) => JSON.stringify(u));
  const [top, count] = mode(usual);
  const [abre, cierra, abre2, cierra2] = top ? JSON.parse(top) : [];
  const sundays = stores.map((s) => s.hours.find((d) => d[0] === sunday)).filter(Boolean);
  return {
    top: top ? { abre, cierra, abre2, cierra2, tiendas: count } : null,
    conHorario: usual.length,
    domingo: { fecha: sunday, abren: sundays.filter((d) => d[1] === 'o').length, total: sundays.length },
  };
}

export function nextSunday(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  return d.toISOString().slice(0, 10);
}

const isSunday = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay() === 0;

/** «Mercadona Adra» si es la única del municipio; si no, con la calle. */
export const nombreTienda = (store) => (store.cityRef.stores.length === 1
  ? `${store.brand} ${store.city}`
  : `${store.brand} ${store.city}, ${store.address}`);

/**
 * Próximo domingo y festivos (fechas especiales de lunes a sábado) que alguna
 * tienda del grupo tiene publicados, con el día de cada tienda.
 * → [{ date, festivo, days: [{ store, day }] }]
 */
export function domingoYFestivos(stores, today, max = 4) {
  const sunday = nextSunday(today);
  const dates = new Set([sunday]);
  for (const s of stores) for (const d of s.hours) if (esEspecial(d) && d[0] >= today && !isSunday(d[0])) dates.add(d[0]);
  return [...dates].sort().slice(0, max).map((date) => ({
    date,
    festivo: !isSunday(date),
    days: stores.map((store) => ({ store, day: store.hours.find((d) => d[0] === date) ?? null })),
  }));
}

/** Slugs con los que un municipio puede coincidir con el de otra cadena. */
export const clavesMunicipio = (provinceCode, name) => new Set(name.split('/').map((part) => {
  const slug = slugify(part.trim());
  return MUNICIPIO_ALIAS[`${provinceCode}|${slug}`] ?? slug;
}));

const CLOSURES = new Set(['TEMPORARY_CLOSING', 'PERMANENT_CLOSING']);

/** Fila de `store_hours` → [fecha, estado, abre, cierra, código, abre2, cierra2]. */
function toDay(row, storeStatus) {
  const state = row.status === 'open' ? 'o' : row.status === 'closed' ? 'c' : 'r';
  const code = CLOSURES.has(row.special_code)
    ? (storeStatus === 'new_opening' ? 'N' : 'T')
    : row.special_code;
  const time = (t) => t?.slice(0, 5) ?? null;
  return [row.date, state, time(row.opens), time(row.closes), code, time(row.opens_2), time(row.closes_2)];
}

/** Marca como cierre temporal (T) las rachas largas de días cerrados. */
export function marcarCierresLargos(days, min) {
  let run = [];
  const flush = () => {
    if (run.length >= min) for (const day of run) day[4] = 'T';
    run = [];
  };
  for (const day of days) {
    const previous = run.at(-1);
    if (previous && Date.parse(day[0]) - Date.parse(previous[0]) !== 86_400_000) flush();
    if (day[1] === 'c') run.push(day);
    else flush();
  }
  flush();
  return days;
}

/** Clave de la cadena en la base de datos y el comparador (Bonpreu es «esclat»). */
export const claveCadena = (chainId) => TIENDA_CADENAS[chainId]?.dbChain ?? chainId;

async function loadChain(chain, today) {
  const key = claveCadena(chain.id);
  const canaryToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Atlantic/Canary' }).format(new Date());
  const monday = fechasSemana(canaryToday < today ? canaryToday : today)[0];
  const [rows, hourRows] = await Promise.all([
    restAll(`stores?select=external_id,name,address,postal_code,city,latitude,longitude,has_parking,has_ready_meals,opened_on,services,status,status_from,status_to,source_date,format,phone,hours_text,store_url&chain=eq.${key}&country=eq.ES&published=eq.true&order=external_id`),
    restAll(`store_hours?select=external_id,date,status,opens,closes,opens_2,closes_2,special_code&chain=eq.${key}&date=gte.${monday}&order=external_id,date`),
  ]);
  if (rows.length < chain.minStores) throw new Error(`Tiendas ${chain.name}: solo ${rows.length} (mínimo ${chain.minStores}).`);

  const statusById = new Map(rows.map((r) => [r.external_id, r.status]));
  const hours = new Map();
  for (const h of hourRows) {
    if (!hours.has(h.external_id)) hours.set(h.external_id, []);
    hours.get(h.external_id).push(toDay(h, statusById.get(h.external_id)));
  }
  const withFutureHours = [...hours.values()].filter((days) => days.some((day) => day[0] >= today)).length;
  if (chain.noHours) {
    // Sin horarios publicados: si aparecen filas, la cadena ha cambiado y hay que revisar las páginas.
    if (hourRows.length) throw new Error(`Tiendas ${chain.name}: hay horarios en store_hours y la cadena está marcada sin horario.`);
  } else if (chain.partialHours) {
    // Text-only schedules cannot be expanded into arbitrary weekdays. Require
    // their source text rather than weakening the other chains' calendar check.
    if (rows.some((row) => !row.hours_text?.original?.trim())) throw new Error(`Tiendas ${chain.name}: falta el horario original.`);
  } else if (withFutureHours < rows.length * 0.9) throw new Error(`Tiendas ${chain.name}: solo ${withFutureHours} de ${rows.length} con horario desde ${today}.`);
  if (chain.longClosureDays) for (const days of hours.values()) marcarCierresLargos(days, chain.longClosureDays);

  const provinces = Object.entries(PROVINCIAS).map(([code, name]) => ({
    code, name, slug: slugify(name), region: regionFromPostalCode(`${code}000`), stores: [], cities: [], others: [],
  }));
  const byCode = new Map(provinces.map((p) => [p.code, p]));
  const renames = MUNICIPIO_RENOMBRES[chain.id] ?? {};

  const stores = rows.map((r) => {
    const province = byCode.get(r.postal_code.slice(0, 2));
    if (!province) throw new Error(`Tienda ${chain.id} ${r.external_id} con código postal sin provincia: ${r.postal_code}`);
    const name = r.city.trim();
    const format = chain.formats?.[r.format] ?? null;
    const store = {
      chain, id: r.external_id, brand: format?.brand ?? chain.name, format: format?.label ?? null,
      officialName: r.name,
      officialUrl: r.store_url,
      address: chain.uppercaseAddresses ? direccion(r.address, chain.abbreviations) : r.address,
      cp: r.postal_code, city: renames[`${province.code}|${slugify(name)}`] ?? capital(name),
      lat: r.hours_text?.coordinates_unverified ? null : r.latitude,
      lon: r.hours_text?.coordinates_unverified ? null : r.longitude,
      phone: chain.showPhone ? r.phone : null,
      originalHours: chain.partialHours || chain.showOriginalHours ? r.hours_text?.original : chain.rollingHours ? r.hours_text?.summary : null,
      originalHoursNeedsReview: (chain.partialHours || chain.showOriginalHours) && r.hours_text?.needs_review === true,
      parking: r.has_parking, readyMeals: r.has_ready_meals,
      opened: r.opened_on, services: r.services ?? [], status: r.status, statusFrom: r.status_from, statusTo: r.status_to,
      checked: r.source_date, hours: hours.get(r.external_id) ?? [],
    };
    province.stores.push(store);
    return store;
  });

  const sunday = nextSunday(today);
  for (const province of provinces) {
    const cities = new Map();
    for (const store of province.stores) {
      const slug = slugify(store.city);
      if (!cities.has(slug)) {
        cities.set(slug, {
          slug, name: store.city, province, stores: [], others: [],
          keys: clavesMunicipio(province.code, store.city),
          url: `${chain.base}${province.slug}/${slug}/`,
        });
      }
      const city = cities.get(slug);
      store.province = province;
      store.cityRef = city;
      city.stores.push(store);
    }
    for (const city of cities.values()) {
      city.stores.sort((a, b) => a.address.localeCompare(b.address, 'es') || a.id.localeCompare(b.id));
      // Dirección de la tienda a partir de la calle; si se repite, -2, -3…
      const used = new Set();
      for (const store of [...city.stores].sort((a, b) => a.id.localeCompare(b.id))) {
        const base = slugify(store.address) || store.cp;
        let slug = base;
        for (let n = 2; used.has(slug); n += 1) slug = `${base}-${n}`;
        used.add(slug);
        store.slug = slug;
        store.url = `${city.url}${slug}/`;
      }
      // Con una sola tienda, la página del municipio es noindex: se enlaza la ficha.
      city.link = city.stores.length === 1 ? city.stores[0].url : city.url;
    }
    province.cities = [...cities.values()].sort(byName);
    province.url = `${chain.base}${province.slug}/`;
    const provinceToday = /^(35|38)$/.test(province.code) ? canaryToday : today;
    province.hours = resumenHorario(province.stores, nextSunday(provinceToday));
  }

  const active = provinces.filter((p) => p.stores.length);
  const regions = Object.entries(REGION_NAMES)
    .map(([id, name]) => ({
      id, name, slug: slugify(name),
      provinces: active.filter((p) => p.region === id).sort(byName),
    }))
    .filter((r) => r.provinces.length)
    .sort(byName);
  for (const region of regions) region.count = region.provinces.reduce((n, p) => n + p.stores.length, 0);

  return {
    chain, today,
    checked: rows.reduce((max, r) => (r.source_date > max ? r.source_date : max), ''),
    stores, provinces: active, regions, others: [],
    cities: active.flatMap((p) => p.cities),
    hours: resumenHorario(stores, sunday),
  };
}

/** Relaciona cada municipio y provincia de `dir` con los de la cadena `other`. */
export function cruzar(dir, other) {
  dir.others.push(other);
  for (const province of dir.provinces) {
    const twin = other.provinces.find((p) => p.code === province.code) ?? null;
    const matched = new Set();
    let shared = 0;
    for (const city of province.cities) {
      const same = twin ? twin.cities.filter((c) => [...c.keys].some((k) => city.keys.has(k))) : [];
      same.forEach((c) => matched.add(c));
      if (same.length) shared += 1;
      city.others.push({ chain: other.chain, cities: same, stores: same.flatMap((c) => c.stores) });
    }
    // Municipios de la otra cadena sin ninguna tienda de esta cerca (también por
    // distancia, porque las cadenas no siempre escriben igual el nombre).
    const alone = (twin?.cities ?? [])
      .filter((c) => !matched.has(c))
      .filter((c) => c.stores.every(tieneCoordenadas) && dir.stores.every(tieneCoordenadas))
      .filter((c) => !c.stores.some((s) => dir.stores.some((o) => Math.abs(o.lat - s.lat) < 0.1 && km(o, s) <= ALONE_KM)))
      .sort((a, b) => b.stores.length - a.stores.length || byName(a, b));
    province.others.push({ chain: other.chain, province: twin, shared, alone });
  }
}

async function loadAll() {
  if (!apiConfigured) {
    throw new Error('Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY: no se pueden generar las páginas de tiendas.');
  }
  const today = hoyMadrid();
  const directories = await Promise.all(TIENDA_IDS.map((id) => loadChain(TIENDA_CADENAS[id], today)));
  for (const dir of directories) for (const other of directories) if (other !== dir) cruzar(dir, other);
  return Object.fromEntries(directories.map((dir) => [dir.chain.id, dir]));
}

let cached = null;

/** Todos los directorios. Una sola carga por compilación. */
export function loadDirectorios() {
  cached ??= loadAll().catch((error) => { cached = null; throw error; });
  return cached;
}

export const loadTiendas = async (chainId) => (await loadDirectorios())[chainId];

const BASICS = ['leche-entera', 'huevos', 'yogur-natural', 'aceite-de-oliva-virgen-extra', 'arroz-redondo', 'espaguetis', 'tomate-frito', 'atun-en-aceite', 'pan-de-molde', 'pechuga-de-pollo', 'platanos', 'patatas'];

const cachedBasics = new Map();

/** El producto más barato por kilo, litro o unidad de cada básico (CP de referencia). */
export function loadBasicos(chainId) {
  if (!cachedBasics.has(chainId)) {
    cachedBasics.set(chainId, (async () => {
      const found = [];
      for (const slug of BASICS) {
        const config = PRODUCTS.find((p) => p.slug === slug);
        if (!config) continue;
        try {
          const key = claveCadena(chainId);
          const items = await searchStore(key, config.query, REFERENCE_CP[key], { limit: 60 });
          const best = items.filter((i) => matches(i, config)).sort((a, b) => a.ppu - b.ppu || a.price - b.price)[0];
          if (best) found.push({ config, item: best });
        } catch { /* sin ese básico: el bloque sale con los demás */ }
      }
      return found;
    })());
  }
  return cachedBasics.get(chainId);
}
