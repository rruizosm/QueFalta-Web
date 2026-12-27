// Public endpoints used by Plusfresc's own locator. Never infer weekdays from
// an unlabelled time range, or opening dates from the occupancy chart.
import { PROVINCIAS } from '../../src/data/provincias.js';
import { cityName, isHoliday } from './caprabo-stores.mjs';
export const CHAIN = 'plusfresc';
export const SOURCE_URL = 'https://www.plusfresc.cat/es/localiza-tu-super/';
export const API_URL = 'https://www.plusfresc.cat/wp-json/plusfresc-api/v1/';
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00Z`) + n * 86400000).toISOString().slice(0, 10);
const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const fold = (v) => clean(v).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const CITIES = {
  'la seu': "La Seu d'Urgell", 'pobla segur': 'La Pobla de Segur',
  'vilafortuny(cambrils': 'Cambrils', 'bell-lloc': "Bell-lloc d'Urgell",
  'hospitalet de llobregat': "L'Hospitalet de Llobregat", 'vielha/viella': 'Vielha e Mijaran',
  'benavent de segria': 'Benavent de Segrià', 'pobla de cervoles': 'La Pobla de Cérvoles',
  'la pobla de cervoles': 'La Pobla de Cérvoles', 'alfarras': 'Alfarràs', 'seros': 'Seròs',
  'alcarras': 'Alcarràs', 'bellvis': 'Bellvís', 'rossello': 'Rosselló',
  'tarrega': 'Tàrrega', 'termens': 'Térmens', 'golmes': 'Golmés',
  'albatarrec': 'Albatàrrec', 'mataro': 'Mataró',
  "esterri d'aneu": "Esterri d'Àneu",
};
const EMPTY = { opens: null, closes: null, opens_2: null, closes_2: null };
const DAY = { dill: 1, dll: 1, dm: 2, dim: 2, dx: 3, dj: 4, dij: 4, div: 5, diss: 6, dis: 6, dss: 6, dissabte: 6, dium: 7, diumenge: 7 };
const TOKEN = Object.keys(DAY).sort((a, b) => b.length - a.length).join('|');

export function parseRanges(text) {
  if (/^tancat$/i.test(clean(text))) return { status: 'closed', ...EMPTY };
  // Match complete time tokens, then reject any remaining non-separator text.
  const re = /(?<![\d.])(\d{1,2})(?:[.:](\d{2}))?\.?\s*h?\b/gi;
  const times = [...text.matchAll(re)];
  if (![2, 4].includes(times.length) || text.replace(re, '').replace(/[\s\-/a:]/gi, '')) return null;
  const values = times.map((m) => `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`);
  if (values.some((v) => !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v))) return null;
  if (values.some((v, i) => i && v <= values[i - 1])) return null;
  return { status: 'open', ...EMPTY, opens: values[0], closes: values[1], opens_2: values[2] ?? null, closes_2: values[3] ?? null };
}

export function parseWeek(raw) {
  const text = fold(raw), week = {}, issues = [];
  const selectors = [...text.matchAll(new RegExp(`\\b(?:${TOKEN})(?:\\s*(?:-|i)\\s*(?:${TOKEN}))*\\b`, 'g'))];
  for (let i = 0; i < selectors.length; i++) {
    const match = selectors[i];
    const body = text.slice(match.index + match[0].length, selectors[i + 1]?.index ?? text.length).replace(/^[\s:]+|[\s/]+$/g, '');
    const days = [];
    for (const group of match[0].split(/\s+i\s+/)) {
      const tokens = group.match(new RegExp(TOKEN, 'g')).map((token) => DAY[token]);
      if (group.includes('-')) {
        if (tokens.length !== 2 || tokens[0] >= tokens[1]) throw new Error('Plusfresc: rango de días inválido');
        days.push(...Array.from({ length: tokens[1] - tokens[0] + 1 }, (_, n) => tokens[0] + n));
      } else days.push(...tokens);
    }
    const range = parseRanges(body);
    if (!range) { issues.push(body); continue; }
    for (const day of days) {
      if (Object.hasOwn(week, day)) throw new Error('Plusfresc: días semanales repetidos');
      week[day] = range;
    }
  }
  return { week, issues };
}

export function buildDirectory(shops, details, { today, syncedAt, days = 42 }) {
  if (!Array.isArray(shops) || !shops.length || !/^\d{4}-\d{2}-\d{2}$/.test(today) || addDays(today, 0) !== today || !Number.isInteger(days) || days < 7 || days > 60) throw new Error('Plusfresc: opciones o listado inválidos');
  const stores = [], hours = [], issues = [], ids = new Set();
  const coordinates = new Map();
  for (const row of shops) {
    const key = `${row.latitude},${row.longitude}`;
    coordinates.set(key, (coordinates.get(key) ?? 0) + 1);
  }
  for (const row of shops) {
    const id = row.shop_id, detail = details[id];
    if (typeof id !== 'string' || !/^[A-Z0-9]+$/.test(id) || ids.has(id) || !detail || clean(detail.address) !== clean(row.address) || clean(detail.name) !== clean(row.shop_name)) throw new Error(`Plusfresc ${id}: ficha ausente o inconsistente`);
    ids.add(id);
    // Ficha sin terminar en el origen (coordenadas 1,1 y sin horario): no se publica todavía.
    if (row.latitude === 1 && row.longitude === 1 && !clean(detail.opening)) { issues.push({ id, reason: 'unfinished_listing' }); continue; }
    const lines = row.address.split(/\r?\n/).map(clean).filter(Boolean);
    const postal = lines.findIndex((line) => /^\d{5}\s+/.test(line));
    if (postal < 1) throw new Error(`Plusfresc ${id}: dirección sin CP`);
    const [, cp, rawCity] = /^(\d{5})\s+(.+)$/.exec(lines[postal]);
    if (!['08', '17', '22', '25', '43', '50'].includes(cp.slice(0, 2)) || !Number.isFinite(row.latitude) || !Number.isFinite(row.longitude) || row.latitude < 40 || row.latitude > 43.5 || row.longitude < -1 || row.longitude > 4) throw new Error(`Plusfresc ${id}: ubicación inválida`);
    const name = clean(row.shop_name), format = /^sunka$/i.test(name) ? 'sunka' : /^plusfr[eé]sc:/i.test(name) ? 'plusfresc' : null;
    if (!format) throw new Error(`Plusfresc ${id}: enseña desconocida`);
    for (const field of ['has_parking', 'has_butcher', 'has_fish', 'has_wifi']) if (typeof detail[field] !== 'boolean') throw new Error(`Plusfresc ${id}: servicio inválido ${field}`);
    const phone = clean(detail.phone).replace(/[\s-]/g, '').replace(/^\+34/, '');
    if (phone && !/^[6789]\d{8}$/.test(phone)) throw new Error(`Plusfresc ${id}: teléfono inválido`);
    const original = clean(detail.opening);
    if (!original) throw new Error(`Plusfresc ${id}: horario original vacío`);
    const { week, issues: unreadable } = parseWeek(original);
    const unverified = coordinates.get(`${row.latitude},${row.longitude}`) > 1;
    if (unverified) issues.push({ id, reason: 'duplicate_coordinates' });
    if (unreadable.length || !Object.keys(week).length) issues.push({ id, reason: 'partial_or_unlabelled_hours', unreadable });
    stores.push({ chain: CHAIN, external_id: id, country: 'ES', name, format,
      address: lines[0], address_extra: null, postal_code: cp, city: CITIES[fold(rawCity)] ?? cityName(rawCity), province: PROVINCIAS[cp.slice(0, 2)],
      // Preserve official coordinates, explicitly flag conflicts for consumers.
      // The website suppresses flagged points and distances and searches by address.
      latitude: row.latitude, longitude: row.longitude, phone: phone || null,
      has_parking: detail.has_parking, has_ready_meals: null, opened_on: null,
      services: [['has_butcher', 'carniceria'], ['has_fish', 'pescaderia'], ['has_wifi', 'wifi_gratis']].filter(([key]) => detail[key]).map(([, tag]) => tag),
      status: null, status_from: null, status_to: null, published: true, retired_at: null,
      hours_text: { original, weekly: week, coordinates_unverified: unverified,
        needs_review: unreadable.length > 0 || (!Object.keys(week).length && !parseRanges(original)) },
      store_url: null, source_url: `${API_URL}shop-details/${id}`, source_date: today, synced_at: syncedAt });
    const monday = addDays(today, -(new Date(`${today}T12:00Z`).getUTCDay() + 6) % 7);
    for (let date = monday; date < addDays(today, days); date = addDays(date, 1)) {
      // Zaragoza shares Aragón's calendar with Huesca. Unknown years are omitted.
      if (isHoliday(date, cp.startsWith('50') ? `22${cp.slice(2)}` : cp) || (['08', '17', '25', '43'].includes(cp.slice(0, 2)) && date.endsWith('-12-26'))) continue;
      const range = week[new Date(`${date}T12:00Z`).getUTCDay() || 7];
      if (range) hours.push({ chain: CHAIN, external_id: id, date, ...range, special_code: 'WEEKLY', source_date: today, synced_at: syncedAt });
    }
  }
  return { stores, hours, issues };
}

export function assertDirectory({ stores, hours }, { minStores = 90, previousIds = [] } = {}) {
  const ids = new Set(stores.map((s) => s.external_id));
  if (stores.length < minStores || ids.size !== stores.length || previousIds.filter((id) => !ids.has(id)).length > previousIds.length * 0.02) throw new Error('Plusfresc: directorio incompleto o pérdida de IDs');
  if (stores.some((s) => s.chain !== CHAIN || !s.hours_text.original) || hours.some((h) => h.chain !== CHAIN || !ids.has(h.external_id))) throw new Error('Plusfresc: filas inconsistentes');
}
