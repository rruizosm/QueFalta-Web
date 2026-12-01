// Official Aldi/Uberall locator. Keep only directory fields, never raw contacts.
import { PROVINCIAS } from '../../src/data/provincias.js';
import { parseDay, addDays } from './ametller-stores.mjs';
export { addDays };
export const CHAIN = 'aldi';
export const SOURCE_URL = 'https://www.aldi.es/encuentra-tu-supermercado.html';
export const API_URL = 'https://www.aldi.es/api/store/uberall';
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const fold = (s) => clean(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const TAGS = {
  horno: 'panaderia', aparcamiento: 'parking', 'carros de la compra': 'carros_compra',
  'estaciones de recarga de coches electricos': 'e_charger',
  'accesible sin barreras': 'wheelchair', 'aseo para clientes': 'customer_toilet',
  'carro de supermercado pequeno para ninos': 'carros_infantiles',
  'centro comercial': 'centro_comercial', 'estacion de embalaje': 'estacion_embalaje',
};
const NATIONAL = new Set('01-01 01-06 05-01 08-15 10-12 11-01 12-06 12-08 12-25'.split(' '));
// Conservative exclusions in addition to the published exceptions. A regional
// or local holiday not listed here can still change the usual opening hours.
export function uncertainHoliday(date, cp) {
  const md = date.slice(5);
  return NATIONAL.has(md)
    || (md === '12-26' && ['07', '08', '17', '25', '43'].includes(cp.slice(0, 2)))
    || ['2026-04-02', '2026-04-03', '2026-04-06', '2026-12-07', '2027-03-25', '2027-03-26', '2027-03-29'].includes(date);
}
const isoDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || addDays(value, 0) !== value) throw new Error('fecha inválida');
  return value;
};
function dayHours(day) {
  if (day.closed !== true && day.closed !== false && !day.from1 && !day.to1) throw new Error('día sin estado ni horas');
  return parseDay(day);
}
export function buildHours(row, { today, syncedAt, days = 42 }) {
  const week = new Map(), special = new Map();
  if (!Array.isArray(row.openingHours) || !Array.isArray(row.specialOpeningHours)) throw new Error('calendario inválido');
  for (const day of row.openingHours) {
    if (!Number.isInteger(day.dayOfWeek) || day.dayOfWeek < 1 || day.dayOfWeek > 7 || week.has(day.dayOfWeek)) throw new Error('día semanal inválido o repetido');
    week.set(day.dayOfWeek, dayHours(day));
  }
  for (const day of row.specialOpeningHours) {
    const date = isoDate(day.date);
    if (special.has(date)) throw new Error('fecha especial repetida');
    special.set(date, dayHours(day));
  }
  const monday = addDays(today, -(new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7);
  const dates = new Set(Array.from({ length: days }, (_, i) => addDays(monday, i)));
  for (const date of special.keys()) if (date >= monday && date <= addDays(today, 180)) dates.add(date);
  return [...dates].sort().flatMap((date) => {
    const explicit = special.has(date);
    if (!explicit && (date >= addDays(monday, days) || uncertainHoliday(date, row.zip))) return [];
    const day = special.get(date) ?? week.get(new Date(`${date}T12:00:00Z`).getUTCDay() || 7);
    if (!day) return []; // An omitted day (including Sunday) remains unknown.
    return [{ chain: CHAIN, external_id: String(row.id), date, ...day,
      special_code: explicit ? 'SPECIAL_HOURS' : 'WEEKLY', source_date: today, synced_at: syncedAt }];
  });
}
export function buildDirectory(locations, { today, syncedAt, days = 42 }) {
  isoDate(today);
  if (!Number.isInteger(days) || days < 14 || days > 60 || !Number.isFinite(Date.parse(syncedAt))) throw new Error('opciones inválidas');
  const stores = [], hours = [], ids = new Set(), addresses = new Set(), missingHours = [];
  for (const row of locations) {
    if (row.country !== 'ES') throw new Error(`país inesperado: ${row.id}`);
    const id = clean(row.id), cp = clean(row.zip), address = clean(row.streetAndNumber), city = clean(row.city);
    if (!/^\d+$/.test(id) || ids.has(id)) throw new Error(`ID inválido o repetido: ${id}`);
    ids.add(id);
    if (!address || !city || !/^\d{5}$/.test(cp) || !PROVINCIAS[cp.slice(0, 2)]) throw new Error(`${id}: dirección inválida`);
    const identity = `${cp}|${fold(address)}`;
    if (addresses.has(identity)) throw new Error(`${id}: dirección repetida; revisar traslado`);
    addresses.add(identity);
    const canary = /^(35|38)/.test(cp);
    if (!Number.isFinite(row.lat) || !Number.isFinite(row.lng) || (canary
      ? row.lat < 27 || row.lat > 30 || row.lng < -19 || row.lng > -13
      : row.lat < 35 || row.lat > 44 || row.lng < -10 || row.lng > 5)) throw new Error(`${id}: coordenadas inválidas`);
    const tags = new Set();
    if (!Array.isArray(row.services)) throw new Error(`${id}: servicios inválidos`);
    for (const service of row.services) {
      const tag = TAGS[fold(service)];
      if (!tag) throw new Error(`${id}: servicio desconocido: ${clean(service)}`);
      tags.add(tag);
    }
    const storeHours = buildHours(row, { today, syncedAt, days });
    if (!storeHours.some((h) => h.date >= today)) missingHours.push(id);
    stores.push({ chain: CHAIN, external_id: id, country: 'ES', name: clean(row.name) || 'ALDI',
      address, address_extra: clean(row.addressExtra) || null, postal_code: cp, city,
      province: PROVINCIAS[cp.slice(0, 2)], latitude: row.lat, longitude: row.lng,
      phone: null, has_parking: tags.has('parking') ? true : null, has_ready_meals: null,
      services: [...tags].filter((t) => t !== 'parking').sort(), opened_on: null,
      status: null, status_from: null, status_to: null, published: true, retired_at: null,
      source_url: `${API_URL}/${id}/es`, source_date: today, synced_at: syncedAt, format: null,
      store_url: SOURCE_URL, hours_text: { identifier: clean(row.identifier),
        weekly: row.openingHours, special: row.specialOpeningHours,
        notes: clean(row.openingHoursNotes) || null } });
    hours.push(...storeHours);
  }
  return { stores, hours, missingHours };
}
export function assertDirectory(dir, { minStores = 500, previousCount = 0 } = {}) {
  if (dir.stores.length < Math.max(minStores, previousCount * 0.98)) throw new Error('directorio incompleto: cae el número de tiendas');
  if (dir.missingHours.length > dir.stores.length * 0.02) throw new Error('faltan calendarios en más del 2 % de tiendas');
  if (dir.stores.some((s) => s.phone !== null)) throw new Error('contactos inesperados');
}
