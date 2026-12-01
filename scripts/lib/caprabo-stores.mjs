// Public data embedded in the official locator. Parse JSON, never execute JS.
import { PROVINCIAS } from '../../src/data/provincias.js';

export const CHAIN = 'caprabo';
export const SOURCE_URL = 'https://www.caprabo.com/es/home/localizador-de-supermercados/index.html?tk=0';
export const DATA_URL = 'https://www.caprabo.com/system/modules/com.caprabo.mrmmccann.caprabocom.formatters/resources/js/localizador.js';
export const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const clean = (value) => String(value ?? '').replace(/[´’]/g, "'").replace(/\s+/g, ' ').trim();
const key = (value) => clean(value).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const CITY_NAMES = {
  'santa margarida i els mon': 'Santa Margarida i els Monjos',
  'santa maria de palautorde': 'Santa Maria de Palautordera',
  "l'hospitalet de llobregat": "L'Hospitalet de Llobregat",
  "platja d'aro": "Castell d'Aro, Platja d'Aro i s'Agaró",
  'sant carles de la rapita': 'La Ràpita',
  "seu d'urgell": "La Seu d'Urgell",
};
const LOWER = new Set(['de', 'del', 'la', 'les', 'el', 'els', 'i', 'en', 'a']);
export function cityName(value) {
  return CITY_NAMES[key(value)] ?? clean(value).toLocaleLowerCase('ca').split(' ').map((word, i) => (
    i && LOWER.has(word) ? word : word.replace(/(^|[-'])(\p{L})/gu, (_, sep, c) => sep + c.toLocaleUpperCase('ca'))
  )).join(' ');
}

export function parseListing(script) {
  const match = /\bvar\s+json\s*=\s*(\[[\s\S]*?\]);/.exec(script);
  if (!match) throw new Error('Caprabo: no se encuentra el listado JSON');
  const rows = JSON.parse(match[1]);
  if (!Array.isArray(rows) || !rows.length || rows.some((r) => !r || typeof r !== 'object')) throw new Error('Caprabo: listado inválido');
  return rows;
}

export const isCaprabo = (s) => s.tipo === 'SUPERMERCADO' && /^CAPRABO\b/i.test(clean(s.nombre_web)) && /^\d{5}$/.test(clean(s.cp));

// BOE-A-2025-21667 / BOE-A-2026-21254. These dates are excluded, never
// interpreted as closures. Local holidays are not available from the locator.
const HOLIDAYS = {
  2026: {
    common: '01-01 01-06 04-03 05-01 08-15 10-12 11-01 12-06 12-08 12-25',
    ct: '04-06 06-24 09-11 12-26', ar: '04-02 04-23 11-02 12-07',
  },
  2027: {
    common: '01-01 01-06 03-26 05-01 08-15 10-12 11-01 12-06 12-08 12-25',
    ct: '03-29 06-24 09-11', ar: '03-25 04-23 08-16',
  },
};
export function isHoliday(date, postalCode) {
  const calendar = HOLIDAYS[date.slice(0, 4)];
  const province = postalCode.slice(0, 2);
  if (!calendar || !['08', '17', '25', '43', '22'].includes(province)) return true;
  const days = `${calendar.common} ${province === '22' ? calendar.ar : calendar.ct}`.split(' ');
  // Aran has its own substitution; conservatively omit 17 June throughout Lleida.
  return days.includes(date.slice(5)) || (province === '25' && date.slice(5) === '06-17');
}

const DAYS = ['d', 'l', 'm', 'x', 'j', 'v', 's'];
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/;
export function parseWeek(row) {
  return Object.fromEntries(DAYS.map((day) => {
    const values = ['ap_1', 'ci_1', 'ap_2', 'ci_2'].map((suffix) => clean(row[`hora_${day}_${suffix}`]));
    const [opens, closes, opens2, closes2] = values;
    if (values.every((v) => !v)) return [day, null];
    if (values.some((v) => v && !TIME.test(v)) || !opens || !closes || opens >= closes || opens === '24:00'
      || Boolean(opens2) !== Boolean(closes2) || (opens2 && (opens2 <= closes || opens2 >= closes2))) {
      throw new Error(`Caprabo ${row.ceco}: horario inválido (${day})`);
    }
    return [day, { opens, closes, opens_2: opens2 || null, closes_2: closes2 || null }];
  }));
}

export function buildDirectory(listing, { today, syncedAt, days = 42 }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || !Number.isInteger(days) || days < 7 || days > 60) throw new Error('Caprabo: fechas inválidas');
  const candidates = listing.filter(isCaprabo);
  const stores = [], hours = [], issues = [], ids = new Set();
  for (const row of candidates) {
    const id = clean(row.ceco), cp = clean(row.cp), address = clean(row.direccion), city = cityName(row.municipio);
    const latitude = Number(clean(row.latitud).replace(',', '.')), longitude = Number(clean(row.longitud).replace(',', '.'));
    if (!/^\d+$/.test(id) || ids.has(id) || !address || !city || !PROVINCIAS[cp.slice(0, 2)]
      || !clean(row.latitud) || !clean(row.longitud) || !Number.isFinite(latitude) || !Number.isFinite(longitude)
      || latitude < 40 || latitude > 43.5 || longitude < -1 || longitude > 4) throw new Error(`Caprabo ${id}: ubicación o identificador inválido`);
    ids.add(id);
    const week = parseWeek(row);
    if (key(PROVINCIAS[cp.slice(0, 2)]) !== key(row.provincia)) issues.push(`${id}: provincia corregida por CP ${cp}`);
    stores.push({ chain: CHAIN, external_id: id, country: 'ES', address, postal_code: cp, city,
      province: PROVINCIAS[cp.slice(0, 2)], latitude, longitude, phone: null,
      has_parking: null, has_ready_meals: null, opened_on: null, services: null,
      status: null, status_from: null, status_to: null, name: clean(row.nombre_web), format: 'caprabo',
      hours_text: { weekly: week }, store_url: null, source_url: SOURCE_URL, source_date: today,
      synced_at: syncedAt, published: true, retired_at: null });
    // Include the current Monday, so the whole displayed week is available.
    const monday = addDays(today, -(new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7);
    for (let date = monday; date < addDays(today, days); date = addDays(date, 1)) {
      if (isHoliday(date, cp)) continue;
      const range = week[DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]];
      if (!range) continue; // An empty weekday is unknown, never a confirmed closure.
      hours.push({ chain: CHAIN, external_id: id, date, status: 'open', ...range,
        special_code: 'WEEKLY', source_date: today, synced_at: syncedAt });
    }
  }
  return { stores, hours, issues, excluded: listing.length - candidates.length };
}

export function assertDirectory({ stores, hours }, { minStores = 270, previousCount = 0 } = {}) {
  if (stores.length < Math.max(minStores, previousCount * 0.98)) throw new Error(`Caprabo: directorio incompleto (${stores.length} tiendas)`);
  const withHours = new Set(hours.map((h) => h.external_id));
  if (withHours.size < stores.length * 0.9) throw new Error('Caprabo: faltan horarios en más del 10 % de tiendas');
  if (stores.some((s) => s.phone !== null || !/^CAPRABO\b/i.test(s.name) || s.country !== 'ES')) throw new Error('Caprabo: enseña, país o teléfono inesperado');
}
