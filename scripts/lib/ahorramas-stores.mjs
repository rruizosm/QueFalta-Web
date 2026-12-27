import { PROVINCIAS } from '../../src/data/provincias.js';
import { regionFromPostalCode } from '../../src/data/comparadorZonas.js';
import calendars from '../data/alcampo-holidays.json' with { type: 'json' };

export const CHAIN = 'ahorramas';
export const SOURCE = 'https://www.ahorramas.com/encuentra-tu-tienda';
export const GEOCODER = 'https://www.cartociudad.es/geocoder/api/geocoder/reverseGeocode';
export const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const fold = (v) => clean(v).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const cityKey = (v) => fold(v).replace(/\bdel?\b/g, '').replace(/[^a-z]/g, '');
const EMPTY = { opens: null, closes: null, opens_2: null, closes_2: null };
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const REGIONS = { 'Extremadura': 'ES-EX', 'Comunidad de Madrid': 'ES-MD', 'Castilla-La Mancha': 'ES-CM', 'Castilla y León': 'ES-CL' };
const SERVICES = {
  'alimentacion': 'alimentacion', 'drogueria': 'drogueria', 'carniceria': 'carniceria',
  'charcuteria': 'charcuteria', 'fruteria': 'fruta_y_verdura', 'pescaderia': 'pescaderia',
  'polleria': 'polleria', 'congelados': 'congelados', 'panaderia': 'panaderia',
  // Errata del origen: 12 fichas traen el rótulo cortado («Panaderí»).
  'panaderi': 'panaderia',
  'a comer': 'a_comer', 'recarga de moviles': 'recarga_de_moviles',
  'amazon locker': 'amazon_locker', 'servicio a domicilio': 'servicio_a_domicilio',
  'cajas autocobro': 'cajas_autocobro', 'reciclaje de capsulas de cafe': 'reciclaje_capsulas_cafe',
};

export function decodeHtml(value) {
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ordm: 'º', ordf: 'ª',
    aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü',
    Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', Uuml: 'Ü' };
  return String(value).replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (_, key) => {
    if (key.startsWith('#')) return String.fromCodePoint(parseInt(key.slice(key[1] === 'x' ? 2 : 1), key[1] === 'x' ? 16 : 10));
    if (!(key in entities)) throw new Error(`Ahorramás: entidad HTML desconocida ${key}`);
    return entities[key];
  });
}

export function parseDirectory(html) {
  const value = html.match(/data-locations="([^"]+)"/)?.[1];
  const count = Number(html.match(/data-stores-qty="([\d.]+)"/)?.[1]);
  if (!value || !Number.isInteger(count) || count < 1) throw new Error('Ahorramás: localizador incompatible');
  const rows = JSON.parse(decodeHtml(value));
  if (!Array.isArray(rows) || rows.length !== count) throw new Error('Ahorramás: listado incompleto');
  const links = [...new Set([...html.matchAll(/href="(\/encuentra-tu-tienda\/[^\"]+)"/g)].map((m) => decodeHtml(m[1])))];
  return rows.map((row) => {
    const suffix = `/${row.municipioFormateado}/${row.direccionFormateada}.html`;
    const matches = links.filter((u) => u.endsWith(suffix));
    if (matches.length !== 1) throw new Error(`${row.codtda}: ficha oficial ambigua`);
    return { ...row, store_url: new URL(matches[0], SOURCE).href };
  });
}

export async function fetchDirectory(request = fetch) {
  const response = await request(SOURCE);
  if (!response.ok) throw new Error(`Ahorramás: HTTP ${response.status}`);
  return parseDirectory(await response.text());
}

export const identity = (r) => [r.direccion, r.municipio, r.comunidad, r.latitude, r.longitude];
export function distance(lat, lon, otherLat, otherLon) {
  const rad = Math.PI / 180;
  const h = Math.sin((lat - otherLat) * rad / 2) ** 2 + Math.cos(lat * rad) * Math.cos(otherLat * rad) * Math.sin((lon - otherLon) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function validatePlace(row, entry) {
  if (!entry || JSON.stringify(identity(row)) !== JSON.stringify(entry.identity)) throw new Error(`${row.codtda}: ubicación nueva o modificada; completar CP antes de publicar`);
  const p = entry.result, cp = p?.postalCode;
  if (!/^\d{5}$/.test(cp) || !PROVINCIAS[cp.slice(0, 2)] || p.provinceCode !== cp.slice(0, 2)
    || !p.muni || cityKey(row.municipio) !== cityKey(p.muni)
    || regionFromPostalCode(cp) !== REGIONS[row.comunidad]
    || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)
    || distance(Number(row.latitude), Number(row.longitude), p.lat, p.lng) > 150
    || entry.source !== `${GEOCODER}?lon=${row.longitude}&lat=${row.latitude}`) throw new Error(`${row.codtda}: CP o municipio sin validar`);
  return { cp, province: PROVINCIAS[cp.slice(0, 2)], city: p.muni };
}

function ranges(text) {
  const parts = text.split(' y ').map((v) => v.replace(/^de /, ''));
  if (!parts.length || parts.length > 2) throw new Error(`Ahorramás: tramos desconocidos ${text}`);
  const parsed = parts.map((v) => {
    const m = /^(\d{1,2}:[0-5]\d) a (\d{1,2}:[0-5]\d)$/.exec(v);
    if (!m) throw new Error(`Ahorramás: horas desconocidas ${v}`);
    const times = m.slice(1).map((t) => t.padStart(5, '0'));
    if (times.some((t) => t > '23:59') || times[0] >= times[1]) throw new Error('Ahorramás: horas inválidas');
    return times;
  });
  if (parsed[1] && parsed[0][1] >= parsed[1][0]) throw new Error('Ahorramás: tramos solapados');
  return { ...EMPTY, opens: parsed[0][0], closes: parsed[0][1], opens_2: parsed[1]?.[0] ?? null, closes_2: parsed[1]?.[1] ?? null };
}

export function parseWeekly(original) {
  const text = fold(original);
  let match = /^de lunes a sabado (.+?)(?: - domingos y festivos de (.+))?$/.exec(text);
  if (match) {
    const hours = ranges(match[1]), week = Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [d, hours]));
    if (match[2]) week[7] = ranges(match[2]);
    return week;
  }
  match = /^de lunes a viernes (?:de )?(.+?) y?\s*sabados (?:de )?(.+?)(?: \(festivos con apertura en horario de .+ horas\))?$/.exec(text);
  if (!match) throw new Error(`Ahorramás: horario pendiente de interpretar: ${original}`);
  const hours = ranges(match[1]), saturday = ranges(match[2]);
  return { ...Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, hours])), 6: saturday };
}

export function parseExceptions(row, today, days = 42) {
  const fields = [1, 2, 3].map((n) => clean(row[`excepcionFestivo${n}`])).filter(Boolean);
  if (clean(row.festivos) !== fields.join(', ')) throw new Error(`${row.codtda}: excepciones inconsistentes`);
  const result = new Map();
  for (const text of fields) {
    const m = /^(\d{1,2}) de ([a-z]+) - (abierto|cerrado)(?: \((fiesta nacional|fiesta autonomica|fiesta local|domingo)\))?(?: - de (.+))?$/.exec(fold(text));
    if (!m || !MONTHS.includes(m[2])) throw new Error(`${row.codtda}: excepción desconocida ${text}`);
    const month = MONTHS.indexOf(m[2]) + 1;
    let year = Number(today.slice(0, 4));
    // Only Jan/Feb may cross into the following year, while reading Nov/Dec.
    if (Number(today.slice(5, 7)) >= 11 && month <= 2) year++;
    const date = `${year}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    if (addDays(date, 0) !== date) throw new Error(`${row.codtda}: fecha inválida`);
    if (date < addDays(today, -6) || date >= addDays(today, days)) continue;
    if (m[4] === 'domingo' && new Date(`${date}T12:00Z`).getUTCDay() !== 0) throw new Error(`${row.codtda}: año de excepción ambiguo`);
    if (result.has(date) || (m[3] === 'cerrado' && m[5])) throw new Error(`${row.codtda}: excepción contradictoria`);
    result.set(date, { status: m[3] === 'abierto' ? 'open' : 'closed', ...EMPTY, ...(m[5] ? ranges(m[5]) : {}), special_code: 'SPECIAL' });
  }
  return result;
}

export function buildHours(row, { today, syncedAt, days = 42, cp }) {
  const week = parseWeekly(row.horario), exceptions = parseExceptions(row, today, days), result = [];
  const monday = addDays(today, -(new Date(`${today}T12:00Z`).getUTCDay() + 6) % 7);
  for (let date = monday; date < addDays(today, days); date = addDays(date, 1)) {
    let day = exceptions.get(date);
    if (!day) {
      const md = date.slice(5), region = regionFromPostalCode(cp), holidays = calendars[date.slice(0, 4)]?.regions[region];
      if (!holidays || holidays.includes(md) || ['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'].includes(md)) continue;
      const usual = week[new Date(`${date}T12:00Z`).getUTCDay() || 7];
      if (!usual) continue; // An unmentioned Sunday is unknown, never a closure.
      day = { status: 'open', ...usual, special_code: 'WEEKLY' };
    }
    result.push({ chain: CHAIN, external_id: row.codtda, date, ...day, source_date: today, synced_at: syncedAt });
  }
  return result;
}

export function buildDirectory(raw, places, { today, syncedAt, days = 42 }) {
  if (!Array.isArray(raw) || !Number.isInteger(days) || days < 7 || days > 60 || !/^\d{4}-\d{2}-\d{2}$/.test(today) || addDays(today, 0) !== today) throw new Error('Ahorramás: listado o fechas inválidos');
  const stores = [], hours = [], ids = new Set(), addresses = new Set(), coordinates = new Set();
  for (const row of raw) {
    const id = row.codtda;
    if (!/^\d{6}$/.test(id) || ids.has(id)) throw new Error(`Ahorramás: ID inválido o repetido ${id}`);
    ids.add(id);
    if ([row.cierre, row.cierreDefinitivo, row.sustituto].some((v) => v != null && v !== '')) throw new Error(`${id}: aviso de cierre o sustitución pendiente de revisar`);
    const { cp, city, province } = validatePlace(row, places[id]);
    const prefix = `${row.municipio} - `;
    if (!row.direccion.startsWith(prefix)) throw new Error(`${id}: dirección incompatible`);
    const address = clean(row.direccion.slice(prefix.length)), lat = Number(row.latitude), lon = Number(row.longitude);
    const key = `${cp}|${fold(address)}`, geo = `${lat}|${lon}`;
    if (!address || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < 38 || lat > 42 || lon < -6 || lon > -1
      || addresses.has(key) || coordinates.has(geo)) throw new Error(`${id}: ubicación inválida o duplicada`);
    addresses.add(key); coordinates.add(geo);
    const url = new URL(row.store_url);
    if (url.origin !== 'https://www.ahorramas.com' || !url.pathname.startsWith('/encuentra-tu-tienda/') || !url.pathname.endsWith('.html')) throw new Error(`${id}: URL oficial inválida`);
    const labels = [...new Set([...`${row.secciones ?? ''}${row.servicios ?? ''}`.matchAll(/title="([^"]+)"/g)].map((m) => fold(decodeHtml(m[1]))))];
    if (labels.some((s) => !SERVICES[s])) throw new Error(`${id}: servicio nuevo sin interpretar`);
    const services = [...new Set(labels.map((s) => SERVICES[s]))].sort();
    const place = places[id];
    stores.push({ chain: CHAIN, external_id: id, country: 'ES', name: row.direccion, format: null,
      address, address_extra: null, postal_code: cp, city, province, latitude: lat, longitude: lon,
      phone: null, has_parking: null, has_ready_meals: services.includes('a_comer') ? true : null,
      opened_on: null, services, status: null, status_from: null, status_to: null,
      published: true, retired_at: null, source_url: SOURCE, store_url: url.href,
      source_date: today, synced_at: syncedAt,
      hours_text: { weekly: row.horario, exceptions: [1, 2, 3].map((n) => row[`excepcionFestivo${n}`]).filter(Boolean),
        postal_source: place.source, postal_checked: place.checked, postal_method: 'nearest_ign_address',
        postal_distance_m: Math.round(distance(lat, lon, place.result.lat, place.result.lng)) } });
    hours.push(...buildHours(row, { today, syncedAt, days, cp }));
  }
  return { stores, hours };
}

export function assertDirectory(dir, { minStores = 290, previousIds = [] } = {}) {
  const ids = new Set(dir.stores.map((s) => s.external_id));
  if (ids.size !== dir.stores.length || ids.size < Math.max(minStores, previousIds.length * 0.98)
    || previousIds.filter((id) => !ids.has(id)).length > previousIds.length * 0.02) throw new Error('Ahorramás: caída o duplicados en cobertura');
  if (new Set(dir.hours.map((h) => h.external_id)).size !== ids.size || new Set(dir.hours.map((h) => `${h.external_id}|${h.date}`)).size !== dir.hours.length
    || dir.hours.some((h) => !ids.has(h.external_id))) throw new Error('Ahorramás: horarios incompletos, duplicados o huérfanos');
}
