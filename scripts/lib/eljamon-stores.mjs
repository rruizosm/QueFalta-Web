// Public map data only. Do not execute the JavaScript returned by WordPress.
import { createHash } from 'node:crypto';
import { PROVINCIAS } from '../../src/data/provincias.js';
import { cityName } from './caprabo-stores.mjs';

export const CHAIN = 'eljamon';
export const SOURCE_URL = 'https://www.supermercadoseljamon.com/localiza-tu-tienda';
export const LOCATOR_URL = 'https://portal.supermercadoseljamon.com/Localizador/';
export const API_URL = `${LOCATOR_URL}wp-admin/admin-ajax.php`;
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00Z`) + n * 86400000).toISOString().slice(0, 10);
const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const fold = (v) => clean(v).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// Spelling and abbreviated names only. Coastal nuclei remain separate localities.
const CITIES = {
  '11|cadiz': 'Cádiz', '11|chiclana': 'Chiclana de la Frontera', '11|puerto de santa maria': 'El Puerto de Santa María',
  '14|lucena': 'Lucena', '14|lucena de cordoba': 'Lucena', '14|fernan-nunez': 'Fernán-Núñez',
  '21|calanas': 'Calañas', '21|gibraleon': 'Gibraleón', '21|punta umbria': 'Punta Umbría',
  '21|mazagon': 'Mazagón', '21|matalascanas': 'Matalascañas', '21|la puebla de guzman': 'La Puebla de Guzmán',
  '21|valverde': 'Valverde del Camino', '21|valverde del camino': 'Valverde del Camino',
  '29|benalmadena': 'Benalmádena', '41|alcala de guadaira': 'Alcalá de Guadaíra',
  '41|moron de la frontera': 'Morón de la Frontera', '41|san jose de la rinconada': 'San José de la Rinconada',
};
export const text = (v) => clean(String(v).replace(/<[^>]*>/g, ' ').replace(/&#(x[0-9a-f]+|\d+);/gi, (_, n) => String.fromCodePoint(n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n))).replace(/&(?:nbsp|amp|quot|apos|lt|gt);/g, (s) => ({ '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>' })[s]));
// Same identity rule as Condis: independent of ordering, phone and coordinates.
// Address/CP changes require reconciliation; the sync refuses unexplained losses.
export const identity = (cp, address) => `addr_${createHash('sha256').update(`${cp}|${fold(address)}`).digest('hex').slice(0, 24)}`;

export function parseResponse(html) {
  const match = /\bvar\s+locations\s*=\s*(\{[^\n]+\});/.exec(html);
  if (!match) throw new Error('El Jamón: respuesta sin datos del mapa');
  const { locations } = JSON.parse(match[1]);
  if (!Array.isArray(locations) || !locations.length) throw new Error('El Jamón: listado vacío');
  return locations.map((row) => {
    const h = row.infowindow;
    if (typeof h !== 'string') throw new Error('El Jamón: ficha inválida');
    const name = text(/<h3>([\s\S]*?)<\/h3>/.exec(h)?.[1] ?? '');
    const addressBlock = /<p>([\s\S]*?)<\/p>/.exec(h)?.[1];
    const addressParts = addressBlock?.split(/<br\s*\/?>/i);
    const address = text(addressParts?.[0] ?? '');
    const place = text(addressParts?.slice(1).join(' ') ?? '');
    const location = /^(.*?),\s*(.*?)\s+Spain\s+(\d{5})$/i.exec(place);
    const hoursMatch = /<b>Horario:<\/b>\s*<br\s*\/?>\s*([\s\S]*?)<div class="wpsl-distance"/.exec(h);
    if (!name || !address || !location || !hoursMatch) throw new Error(`El Jamón: ficha incompleta (${name} ${address})`);
    const latitude = Number(row.lat), longitude = Number(row.lng);
    if (!String(row.lat).trim() || !String(row.lng).trim() || !Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < 35.7 || latitude > 38.8 || longitude < -7.6 || longitude > -1.5) throw new Error(`El Jamón: coordenadas inválidas (${address})`);
    return { name, address, city: clean(location[1]), province: clean(location[2]), cp: location[3], latitude, longitude, original: text(hoursMatch[1]), id: identity(location[3], address) };
  });
}

const EMPTY = { opens: null, closes: null, opens_2: null, closes_2: null };
export function parseRange(raw) {
  const value = fold(raw).replace(/[,.;]+$/g, '').trim();
  if (value === 'cerrado') return { status: 'closed', ...EMPTY };
  const m = /^(\d{2}:\d{2}) a (\d{2}:\d{2})(?: y de (\d{2}:\d{2}) a (\d{2}:\d{2}))?(?:, tarde cerrado)?$/.exec(value);
  if (!m) return null;
  const times = m.slice(1).filter(Boolean);
  if (times.some((t, i) => !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t) || (i > 0 && t <= times[i - 1]))) return null;
  return { status: 'open', ...EMPTY, opens: m[1], closes: m[2], opens_2: m[3] ?? null, closes_2: m[4] ?? null };
}
const DAY = { lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, domingo: 7 };
export function parseWeek(original) {
  const value = fold(original), week = {}, issues = [];
  if (!value || /cerrado por fin de temporada|cerrado definitivamente/.test(value)) return { week, issues };
  const re = /\b(?:de )?(lunes a (?:sabado|viernes)|lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s*:/g;
  const groups = [...value.matchAll(re)];
  if (!groups.length || value.slice(0, groups[0].index).trim()) return { week, issues: ['unrecognised_schedule'] };
  for (let i = 0; i < groups.length; i++) {
    const m = groups[i];
    const range = parseRange(value.slice(m.index + m[0].length, groups[i + 1]?.index ?? value.length).trim());
    if (!range) { issues.push(m[1]); continue; }
    const selected = m[1].includes(' a ') ? Array.from({ length: m[1].endsWith('sabado') ? 6 : 5 }, (_, n) => n + 1) : [DAY[m[1]]];
    for (const day of selected) {
      if (week[day]) throw new Error('El Jamón: día de semana repetido');
      week[day] = range;
    }
  }
  return { week, issues };
}

// Junta de Andalucía: Decreto 101/2025 (2026), Decreto 84/2026 (2027).
// Also omit the original Sunday dates when a holiday was moved to Monday.
// These exclusions mean unknown opening hours, never confirmed closures.
const HOLIDAYS = {
  2026: '01-01 01-06 02-28 04-02 04-03 05-01 08-15 10-12 11-01 11-02 12-06 12-07 12-08 12-25',
  2027: '01-01 01-06 02-28 03-01 03-25 03-26 05-01 08-15 08-16 10-12 11-01 12-06 12-08 12-25',
};
export const isHoliday = (date) => !HOLIDAYS[date.slice(0, 4)] || HOLIDAYS[date.slice(0, 4)].split(' ').includes(date.slice(5));

export function buildDirectory(listing, maxico, { today, syncedAt, days = 42, previous = [] }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || addDays(today, 0) !== today || !Number.isInteger(days) || days < 7 || days > 60) throw new Error('El Jamón: fechas inválidas');
  const ids = new Set(), maxicoIds = new Set(maxico.map((s) => s.id));
  if (maxico.some((s) => !listing.some((r) => r.id === s.id))) throw new Error('El Jamón: categorías inconsistentes');
  const stores = [], hours = [], excluded = [], issues = [];
  const coordinates = new Map();
  for (const row of listing) coordinates.set(`${row.latitude},${row.longitude}`, (coordinates.get(`${row.latitude},${row.longitude}`) ?? 0) + 1);
  for (const row of listing) {
    if (ids.has(row.id)) throw new Error(`El Jamón: dirección repetida ${row.address}`);
    ids.add(row.id);
    const reason = /^cash lepe\b/.test(fold(row.name)) ? 'cash_lepe' : maxicoIds.has(row.id) ? 'maxico' : /cerrado definitivamente/.test(fold(row.original)) ? 'permanent_closure' : null;
    if (reason) { excluded.push({ id: row.id, address: row.address, cp: row.cp, reason }); continue; }
    if (fold(row.name) !== 'supermercados el jamon') throw new Error(`El Jamón: enseña desconocida ${row.name}`);
    if (!/^(04|11|14|18|21|23|29|41)\d{3}$/.test(row.cp) || fold(PROVINCIAS[row.cp.slice(0, 2)]) !== fold(row.province)) throw new Error(`El Jamón: provincia/CP incompatibles ${row.address}`);
    const parsed = parseWeek(row.original);
    const seasonal = /cerrado por fin de temporada/.test(fold(row.original));
    const coordinateConflict = coordinates.get(`${row.latitude},${row.longitude}`) > 1;
    if (coordinateConflict) issues.push({ id: row.id, reason: 'duplicate_coordinates' });
    if (!row.original || parsed.issues.length) issues.push({ id: row.id, reason: 'missing_or_ambiguous_hours', details: parsed.issues });
    // Keep localities exactly as supplied (La Antilla, Islantilla, etc.). They
    // are not asserted to be administrative municipalities or merged by CP.
    stores.push({ chain: CHAIN, external_id: row.id, country: 'ES', name: 'Supermercados El Jamón', format: 'eljamon',
      address: row.address, address_extra: null, postal_code: row.cp, city: CITIES[`${row.cp.slice(0, 2)}|${fold(row.city)}`] ?? cityName(row.city), province: PROVINCIAS[row.cp.slice(0, 2)], latitude: row.latitude, longitude: row.longitude,
      phone: null, has_parking: null, has_ready_meals: null, opened_on: null, services: null,
      status: seasonal ? 'temp_closed' : null, status_from: null, status_to: null, published: true, retired_at: null,
      hours_text: { original: row.original, weekly: parsed.week, missing: !row.original, needs_review: parsed.issues.length > 0, coordinates_unverified: coordinateConflict },
      store_url: null, source_url: LOCATOR_URL, source_date: today, synced_at: syncedAt });
    const monday = addDays(today, -(new Date(`${today}T12:00Z`).getUTCDay() + 6) % 7);
    for (let date = monday; date < addDays(today, days); date = addDays(date, 1)) {
      // A newly read weekly schedule cannot retrospectively confirm a day
      // before today. Preserve earlier source rows by starting at today.
      if (date < today) continue;
      if (seasonal) {
        hours.push({ chain: CHAIN, external_id: row.id, date, status: 'closed', ...EMPTY, special_code: 'TEMPORARY_CLOSING', source_date: today, synced_at: syncedAt });
      } else if (!isHoliday(date)) {
        const range = parsed.week[new Date(`${date}T12:00Z`).getUTCDay() || 7];
        if (range) hours.push({ chain: CHAIN, external_id: row.id, date, ...range, special_code: 'WEEKLY', source_date: today, synced_at: syncedAt });
      }
    }
  }
  // An address correction must be reviewed even if it is the only lost ID.
  const unexplained = previous.filter((s) => s.published && !ids.has(s.external_id));
  if (unexplained.length) throw new Error(`El Jamón: IDs ausentes; reconciliar antes de publicar: ${unexplained.map((s) => s.external_id).join(', ')}`);
  return { stores, hours, excluded, issues };
}

export function assertDirectory({ stores, hours, excluded }, { minStores = 340 } = {}) {
  const ids = new Set(stores.map((s) => s.external_id));
  if (stores.length < minStores || ids.size !== stores.length || stores.some((s) => s.chain !== CHAIN) || hours.some((h) => h.chain !== CHAIN || !ids.has(h.external_id))) throw new Error('El Jamón: directorio incompleto o filas inconsistentes');
  if (stores.filter((s) => Object.keys(s.hours_text.weekly).length || s.status === 'temp_closed').length < stores.length * 0.98) throw new Error('El Jamón: pérdida de cobertura horaria');
  if (!excluded.some((s) => s.reason === 'maxico') || !excluded.some((s) => s.reason === 'cash_lepe')) throw new Error('El Jamón: faltan las otras enseñas; comprobar el alcance de la fuente');
}
