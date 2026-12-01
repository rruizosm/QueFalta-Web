import { PROVINCIAS } from '../../src/data/provincias.js';
import { regionFromPostalCode } from '../../src/data/comparadorZonas.js';
import calendars from '../data/alcampo-holidays.json' with { type: 'json' };

export const CHAIN = 'gadis';
export const SOURCE = 'https://www.gadis.es/sitemap.xml';
export const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const fold = (v) => clean(v).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const weekday = (date) => new Date(`${date}T12:00:00Z`).getUTCDay() || 7;
const EMPTY = { opens: null, closes: null, opens_2: null, closes_2: null };
const MONTHS = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, sept: 9, oct: 10, nov: 11, dic: 12 };
const NATIONAL = ['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'];
const REGIONS = ['ES-GA', 'ES-CL'];

// Etiqueta visible → slug de `stores.services`. Aparcamiento y comida preparada
// tienen columna propia.
const SERVICES = {
  'panaderia': 'panaderia', 'pescaderia': 'pescaderia', 'carniceria': 'carniceria', 'charcuteria': 'charcuteria',
  'zumo de naranja fresco': 'zumo_natural', 'cortadora': 'cortadora', 'autocobro': 'cajas_autocobro',
  'pagos con tarjeta u nfc': 'pago_tarjeta_nfc', 'wi-fi': 'wifi_gratis', 'taquilla': 'package',
  'entrada accesible': 'entrada_accesible', 'aseos': 'aseos', 'aseos para silla de ruedas': 'aseos_accesibles',
  'ascensor para silla de ruedas': 'ascensor_accesible', 'carritos adaptados para bebes': 'carros_infantiles',
  'parking para discapacitados': 'parking_movilidad_reducida',
  'parking para patinetes y bicicletas': 'parking_bicis_patinetes',
  'reciclaje de plastico': 'reciclaje_plastico', 'reciclaje de botellas': 'reciclaje_botellas',
  'reciclaje de latas': 'reciclaje_latas', 'reciclaje de pilas': 'reciclaje_pilas',
  'reciclaje de capsulas de cafe': 'reciclaje_capsulas_cafe',
  'reciclaje de aparatos electronicos': 'reciclaje_electronicos',
};
const OWN_COLUMN = ['parking', 'comida preparada'];

/** Localidades que Gadis escribe abreviadas, sin tilde o de dos formas. */
const CITIES = {
  '15|naron': 'Narón', '15|santiago': 'Santiago de Compostela', '15|as pontes': 'As Pontes de García Rodríguez',
  '27|becerrea': 'Becerreá', '27|lourenza': 'Lourenzá', '32|o barco': 'O Barco de Valdeorras',
};
const SMALL = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'o', 'a', 'da', 'do', 'das', 'dos']);

/** Solo cambia los textos publicados íntegramente en mayúsculas. */
export function capitalize(value) {
  const text = clean(value);
  if (text !== text.toLocaleUpperCase('es')) return text;
  return text.toLocaleLowerCase('es').split(' ').map((word, i) => (i && SMALL.has(word) ? word
    : word.replace(/(^|[(\-/.])(\p{L})/gu, (_, sep, c) => sep + c.toLocaleUpperCase('es')))).join(' ');
}

function decodeHtml(value) {
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
  return String(value).replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (_, key) => {
    if (key.startsWith('#')) return String.fromCodePoint(parseInt(key.slice(key[1] === 'x' ? 2 : 1), key[1] === 'x' ? 16 : 10));
    if (!(key in entities)) throw new Error(`Gadis: entidad HTML desconocida ${key}`);
    return entities[key];
  });
}

export function parseSitemap(xml) {
  const urls = [...new Set([...xml.matchAll(/<loc>\s*(https:\/\/www\.gadis\.es\/centros\/[a-z0-9%-]+-\d+)\/?\s*<\/loc>/gi)].map((m) => m[1]))];
  if (!urls.length) throw new Error('Gadis: sitemap sin tiendas');
  return urls;
}

/** Pares «etiqueta, valor» de una de las dos listas de horario; null si no está. */
function pairs(html, kind) {
  const marker = new RegExp(`__center-principal-data-timetable-${kind}-list">`).exec(html);
  if (!marker) return null;
  const row = /^<div><p\b[^>]*>([^<]*)<\/p><p\b[^>]*>([^<]*)<\/p><\/div>/;
  let rest = html.slice(marker.index + marker[0].length);
  const result = [];
  for (let m = row.exec(rest); m; m = row.exec(rest)) {
    result.push([clean(decodeHtml(m[1])), clean(decodeHtml(m[2]))]);
    rest = rest.slice(m[0].length);
  }
  if (!rest.startsWith('</div>')) throw new Error(`Gadis: lista de horario ${kind} incompatible`);
  return result;
}

export function parseStore(html, url) {
  const id = url.match(/-(\d+)$/)?.[1];
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const ld = schemas.find((s) => s['@type'] === 'GroceryStore');
  if (!id || !ld || String(ld.url ?? '').match(/-(\d+)\/?$/)?.[1] !== id) throw new Error(`Gadis: ficha incompatible ${url}`);
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  const weekly = pairs(body, 'normal');
  if (!weekly?.length) throw new Error(`Gadis ${id}: sin horario semanal`);
  // Sin fechas especiales la lista sale vacía; si hay título y no lista, ha cambiado.
  const exceptionList = pairs(body, 'exception'), exceptions = exceptionList ?? [];
  if (!exceptionList && body.includes('Fechas y horarios especiales')) throw new Error(`Gadis ${id}: fechas especiales ilegibles`);
  const services = [...body.matchAll(/__service-card-list-item">\s*<img\b[^>]*>\s*<p\b[^>]*>([^<]*)<\/p>/g)].map((m) => clean(decodeHtml(m[1])));
  if (!services.length && /__service-card-list-item/.test(body)) throw new Error(`Gadis ${id}: servicios ilegibles`);
  return { id, url, name: clean(ld.name), address: ld.address ?? {}, geo: ld.geo ?? {}, phone: ld.telephone ?? null, weekly, exceptions, services };
}

export async function fetchDirectory(request = fetch, concurrency = 3) {
  const text = async (url) => {
    const response = await request(url, { headers: { 'User-Agent': 'QueFalta store directory/1.0' } });
    if (!response.ok) throw new Error(`Gadis: HTTP ${response.status} en ${url}`);
    return response.text();
  };
  const urls = parseSitemap(await text(SOURCE));
  const rows = [];
  let next = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < urls.length) {
      const index = next++;
      rows[index] = parseStore(await text(urls[index]), urls[index]);
    }
  }));
  return rows;
}

/** «09:00 - 14:00 | 17:00 - 21:00» o «Cerrado». */
export function parseHours(value) {
  if (fold(value) === 'cerrado') return { status: 'closed', ...EMPTY };
  const parts = clean(value).split(' | ');
  const parsed = parts.map((part) => {
    const m = /^([01]\d|2[0-3]):([0-5]\d) - ([01]\d|2[0-3]):([0-5]\d)$/.exec(part);
    const range = m && [`${m[1]}:${m[2]}`, `${m[3]}:${m[4]}`];
    if (!range || range[0] >= range[1]) throw new Error(`Gadis: horas desconocidas ${value}`);
    return range;
  });
  if (parsed.length > 2 || (parsed[1] && parsed[0][1] >= parsed[1][0])) throw new Error(`Gadis: tramos desconocidos ${value}`);
  return { status: 'open', opens: parsed[0][0], closes: parsed[0][1], opens_2: parsed[1]?.[0] ?? null, closes_2: parsed[1]?.[1] ?? null };
}

export function parseWeekly(rows) {
  const labels = ['lunes a viernes:', 'sabados:', 'domingos:'];
  if (rows.length !== 3 || rows.some(([label], i) => fold(label) !== labels[i])) throw new Error(`Gadis: semana desconocida ${JSON.stringify(rows)}`);
  const [week, saturday, sunday] = rows.map(([, value]) => parseHours(value));
  return { 1: week, 2: week, 3: week, 4: week, 5: week, 6: saturday, 7: sunday };
}

/** Fecha sin año («8 dic»): la ocurrencia más cercana a hoy. */
export function parseExceptions(rows, today) {
  const result = new Map();
  for (const [label, value] of rows) {
    const m = /^(\d{1,2}) ([a-z]+)\.? - (.+)$/.exec(fold(label));
    if (!m || !MONTHS[m[2]]) throw new Error(`Gadis: fecha especial desconocida ${label}`);
    const year = Number(today.slice(0, 4));
    const options = [year - 1, year, year + 1]
      .map((y) => `${y}-${String(MONTHS[m[2]]).padStart(2, '0')}-${m[1].padStart(2, '0')}`)
      .filter((d) => !Number.isNaN(Date.parse(d)) && addDays(d, 0) === d)
      .sort((a, b) => Math.abs(Date.parse(a) - Date.parse(today)) - Math.abs(Date.parse(b) - Date.parse(today)));
    const date = options[0];
    if (!date || (/domingo/.test(m[3]) && weekday(date) !== 7)) throw new Error(`Gadis: fecha especial inválida ${label}`);
    const day = { ...parseHours(value), special_code: 'SPECIAL' };
    if (result.has(date) && JSON.stringify(result.get(date)) !== JSON.stringify(day)) throw new Error(`Gadis: fecha especial contradictoria ${label}`);
    result.set(date, day);
  }
  return result;
}

/**
 * Desde el lunes de esta semana. `publishedUntil` es la última fecha especial de
 * toda la cadena: más allá, un domingo «Cerrado» puede ser una apertura que
 * todavía no se ha anunciado y se queda sin dato.
 */
export function buildHours(row, { today, syncedAt, days = 42, cp, publishedUntil }) {
  const week = parseWeekly(row.weekly), exceptions = parseExceptions(row.exceptions, today), result = [];
  for (let date = addDays(today, 1 - weekday(today)); date < addDays(today, days); date = addDays(date, 1)) {
    let day = exceptions.get(date);
    if (!day) {
      const md = date.slice(5), holidays = calendars[date.slice(0, 4)]?.regions[regionFromPostalCode(cp)];
      if (!holidays || holidays.includes(md) || NATIONAL.includes(md)) continue;
      const usual = week[weekday(date)];
      if (weekday(date) === 7 && usual.status === 'closed' && !(publishedUntil && date <= publishedUntil)) continue;
      day = { ...usual, special_code: 'WEEKLY' };
    }
    result.push({ chain: CHAIN, external_id: row.id, date, ...day, source_date: today, synced_at: syncedAt });
  }
  return result;
}

function location(row) {
  const cp = clean(row.address.postalCode);
  const province = PROVINCIAS[cp.slice(0, 2)];
  if (!/^\d{5}$/.test(cp) || !province || !REGIONS.includes(regionFromPostalCode(cp))
    || fold(row.address.addressRegion) !== fold(province) || row.address.addressCountry !== 'ES') {
    throw new Error(`Gadis ${row.id}: código postal o provincia sin validar`);
  }
  const published = clean(row.address.addressLocality);
  const city = CITIES[`${cp.slice(0, 2)}|${fold(published)}`] ?? capitalize(published);
  return { cp, province, city };
}

export function buildDirectory(raw, { today, syncedAt, days = 42 }) {
  if (!Array.isArray(raw) || !Number.isInteger(days) || days < 7 || days > 60 || !/^\d{4}-\d{2}-\d{2}$/.test(today) || addDays(today, 0) !== today) throw new Error('Gadis: listado o fechas inválidos');
  const publishedUntil = raw.flatMap((row) => [...parseExceptions(row.exceptions, today).keys()]).sort().at(-1) ?? null;
  const stores = [], hours = [], ids = new Set(), addresses = new Set(), coordinates = new Set();
  for (const row of [...raw].sort((a, b) => Number(a.id) - Number(b.id))) {
    const { id } = row;
    if (!/^\d+$/.test(id) || ids.has(id)) throw new Error(`Gadis: ID inválido o repetido ${id}`);
    ids.add(id);
    const { cp, city, province } = location(row);
    const address = capitalize(row.address.streetAddress);
    const lat = Number(row.geo.latitude), lon = Number(row.geo.longitude);
    const key = `${cp}|${fold(address)}`, geo = `${lat}|${lon}`;
    if (!row.name || !address || !(lat > 39.8 && lat < 43.9) || !(lon > -9.4 && lon < -3.5)
      || addresses.has(key) || coordinates.has(geo)) throw new Error(`Gadis ${id}: ubicación inválida o duplicada`);
    addresses.add(key); coordinates.add(geo);
    const url = new URL(row.url);
    if (url.origin !== 'https://www.gadis.es' || !url.pathname.startsWith('/centros/')) throw new Error(`Gadis ${id}: URL oficial inválida`);
    const phone = row.phone ? String(row.phone).replace(/\D/g, '').replace(/^34(?=\d{9}$)/, '') : null;
    if (phone !== null && !/^[6-9]\d{8}$/.test(phone)) throw new Error(`Gadis ${id}: teléfono desconocido`);
    const labels = row.services.map(fold);
    const unknown = labels.find((label) => !SERVICES[label] && !OWN_COLUMN.includes(label));
    if (unknown) throw new Error(`Gadis ${id}: servicio nuevo sin interpretar: ${unknown}`);
    stores.push({ chain: CHAIN, external_id: id, country: 'ES', name: row.name,
      format: /\bhiper\b/.test(fold(row.name).replace(/-/g, ' ')) ? 'hipermercado' : 'supermercado',
      address, address_extra: null, postal_code: cp, city, province, latitude: lat, longitude: lon, phone,
      has_parking: labels.includes('parking') ? true : null,
      has_ready_meals: labels.includes('comida preparada') ? true : null,
      opened_on: null, services: [...new Set(labels.map((label) => SERVICES[label]).filter(Boolean))].sort(),
      status: null, status_from: null, status_to: null, published: true, retired_at: null,
      source_url: url.href, store_url: url.href, source_date: today, synced_at: syncedAt,
      hours_text: { weekly: row.weekly, exceptions: row.exceptions } });
    hours.push(...buildHours(row, { today, syncedAt, days, cp, publishedUntil }));
  }
  return { stores, hours };
}

export function assertDirectory(dir, { minStores = 220, previousIds = [] } = {}) {
  const ids = new Set(dir.stores.map((s) => s.external_id));
  if (ids.size !== dir.stores.length || ids.size < Math.max(minStores, previousIds.length * 0.97)
    || previousIds.filter((id) => !ids.has(id)).length > previousIds.length * 0.03) throw new Error('Gadis: caída o duplicados en cobertura');
  if (new Set(dir.hours.map((h) => h.external_id)).size !== ids.size || new Set(dir.hours.map((h) => `${h.external_id}|${h.date}`)).size !== dir.hours.length
    || dir.hours.some((h) => !ids.has(h.external_id))) throw new Error('Gadis: horarios incompletos, duplicados o huérfanos');
}
