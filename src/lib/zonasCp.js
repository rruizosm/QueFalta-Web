// Súpers presentes en cada código postal, según el directorio de tiendas
// (tabla `stores`, que rellenan a diario los scripts de tiendas).
//
// Al compilar, /datos/zonas-cp.json guarda, para cada CP con alguna tienda,
// qué cadenas tienen una tienda a menos de ZONE_KM de él (el centro del CP es
// la media de las coordenadas de sus tiendas). El navegador lo pide una vez y
// lo usa en la ficha («Compara en tu zona») en lugar de la huella por comunidad
// de `storesForPostalCode`, que daba por presente a una cadena en toda la
// comunidad aunque no tuviera tiendas cerca.

import { STORES, storesForPostalCode } from '../data/comparadorZonas.js';

/** Una cadena está «en tu zona» si tiene una tienda a menos de estos km. */
export const ZONE_KM = 15;
export const ZONAS_CP_PATH = '/datos/zonas-cp.json';

// Hiperber vende en línea en Alicante y Valencia aunque no haya tienda cerca
// (mismas provincias que `storesForPostalCode`).
const ONLINE = { hiperber: ['03', '46'] };

function km(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/**
 * Filas de `stores` ({ chain, postal_code, latitude, longitude }) →
 * { km, keys: [cadena…], cp: { '28013': máscara de bits sobre keys } }.
 */
export function buildZonasCp(rows) {
  const keys = STORES.map((s) => s.key);
  const bit = new Map(keys.map((k, i) => [k, 2 ** i]));
  const stores = rows
    .map((r) => ({ chain: r.chain, cp: String(r.postal_code ?? ''), lat: Number(r.latitude), lon: Number(r.longitude) }))
    .filter((s) => bit.has(s.chain) && /^\d{5}$/.test(s.cp) && Number.isFinite(s.lat) && Number.isFinite(s.lon) && (s.lat || s.lon));

  // Centro de cada CP: media de sus tiendas (de todas las cadenas).
  const sums = new Map();
  for (const s of stores) {
    const c = sums.get(s.cp) ?? { lat: 0, lon: 0, n: 0 };
    c.lat += s.lat; c.lon += s.lon; c.n += 1;
    sums.set(s.cp, c);
  }

  // Rejilla de ~0,25° para no medir contra las 14.000 tiendas cada vez.
  const CELL = 0.25;
  const cell = (lat, lon) => `${Math.floor(lat / CELL)}:${Math.floor(lon / CELL)}`;
  const grid = new Map();
  for (const s of stores) {
    const k = cell(s.lat, s.lon);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(s);
  }

  const cp = {};
  for (const [code, c] of [...sums].sort(([a], [b]) => a.localeCompare(b))) {
    const center = { lat: c.lat / c.n, lon: c.lon / c.n };
    const gy = Math.floor(center.lat / CELL);
    const gx = Math.floor(center.lon / CELL);
    let mask = 0;
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        for (const s of grid.get(`${gy + dy}:${gx + dx}`) ?? []) {
          const b = bit.get(s.chain);
          if (!(mask & b) && km(center, s) <= ZONE_KM) mask += b;
        }
      }
    }
    cp[code] = mask;
  }
  return { km: ZONE_KM, keys, cp };
}

let pending = null;
/** El JSON de zonas, pedido una sola vez por página. null si no se puede. */
export function loadZonasCp() {
  pending ??= fetch(ZONAS_CP_PATH)
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
  return pending;
}

/** El CP de `data.cp` más cercano (en número) de la misma provincia. */
function closestCode(data, cp) {
  if (cp in data.cp) return cp;
  const n = Number(cp);
  let best = null;
  for (const code of Object.keys(data.cp)) {
    if (code.slice(0, 2) !== cp.slice(0, 2)) continue;
    if (best == null || Math.abs(Number(code) - n) < Math.abs(Number(best) - n)) best = code;
  }
  return best;
}

/**
 * Súpers con tienda cerca de `cp`, en orden canónico. Sin datos para el CP (ni
 * para su provincia) o sin ninguna cadena, se queda con la huella por comunidad.
 */
export function zoneStoresFromData(data, cp) {
  const regional = storesForPostalCode(cp);
  if (!data?.cp || !regional.length) return regional;
  const code = closestCode(data, cp);
  if (!code) return regional;
  const mask = data.cp[code];
  const near = new Set(data.keys.filter((_, i) => Math.floor(mask / 2 ** i) % 2 === 1));
  for (const [key, provinces] of Object.entries(ONLINE)) {
    if (provinces.includes(cp.slice(0, 2))) near.add(key);
  }
  const stores = STORES.filter((s) => near.has(s.key));
  return stores.length ? stores : regional;
}

/** Súpers con tienda cerca de `cp` (asíncrono: pide el JSON la primera vez). */
export async function zoneStoresForPostalCode(cp) {
  if (!cp) return [];
  return zoneStoresFromData(await loadZonasCp(), cp);
}
