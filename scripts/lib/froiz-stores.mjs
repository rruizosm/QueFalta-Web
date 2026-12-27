// Lectura del localizador oficial de Froiz (localizador.froiz.com). Funciones
// puras, sin red. Formato y reglas: scripts/README-froiz-stores-sync.md.
//
// Froiz publica un horario semanal por tienda, sin calendario de festivos: las
// filas de `store_hours` se generan y los festivos quedan sin dato.
import { isPossibleHoliday } from './alcampo-stores.mjs';

export const CHAIN = 'froiz';
export const SOURCE = 'https://localizador.froiz.com/';
export const STORES_URL = 'https://localizador.froiz.com/api/stores?all=true';
export const TYPES_URL = 'https://localizador.froiz.com/api/store-types.json';

export const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** 1 = lunes … 7 = domingo. */
const weekday = (date) => new Date(`${date}T12:00:00Z`).getUTCDay() || 7;
const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const EMPTY = { opens: null, closes: null, opens_2: null, closes_2: null };
const FORMATS = new Set(['hipermercado', 'supermercado']);

// Ubicaciones que Froiz no publica o publica mal, geolocalizadas por dirección
// en CartoCiudad (IGN) el 30-11-2026. `codEnt-codSubent` → [dirección, valor
// publicado, latitud, longitud]. Solo se aplican mientras Froiz mantenga esa
// dirección y ese valor.
const LOCATION_FIXES = new Map([
  // Pinto: sin coordenadas.
  ['1-195', ['Avda. Juan Pablo II, 24', '', 40.259315, -3.702012]],
  // Alcobendas: la web la sitúa en el sur de Madrid.
  ['1-247', ['Salvador Allende, 6', '40.375256,-3.759154', 40.537012, -3.635572]],
  // Fisterra: la web la sitúa en Corcubión. El 67 no figura: se usa el número 65.
  ['1-53', ['Paseo da Ribeira, 67', '42.941212,-9.190792', 42.904758, -9.262437]],
]);

/** Solo coordenadas dentro de la España peninsular, donde está la cadena. */
function coordinates(latitude, longitude) {
  return typeof latitude === 'number' && typeof longitude === 'number'
    && latitude > 36 && latitude < 43.9 && longitude > -9.4 && longitude < 3.4
    ? { latitude, longitude } : null;
}

export function locate(externalId, address, row) {
  const published = row.lat == null || row.lng == null ? '' : `${row.lat},${row.lng}`;
  const fix = LOCATION_FIXES.get(externalId);
  if (fix && fix[0] === address && fix[1] === published) return { latitude: fix[2], longitude: fix[3], fixed: true };
  const location = coordinates(row.lat, row.lng);
  return location ? { ...location, fixed: false } : null;
}

// ── Aperturas anunciadas por Froiz ───────────────────────────────────────────

// El localizador solo marca como abiertas en domingo 5 tiendas de A Coruña. La
// web de Froiz (https://froiz.es/abrimos-en-diciembre-2026/, 18-12-2026) lista
// otros centros que abren los domingos 20 y 27 de diciembre. `codEnt-codSubent`
// → [dirección publicada, apertura, cierre]. Solo se aplican mientras la ficha
// del localizador mantenga esa dirección. Tras el 27-12 no tienen efecto.
// Plaza Elíptica (Vigo) = Praza Francisco Fernández del Riego (1-81).
export const NOTICE_SUNDAYS = ['2026-12-20', '2026-12-27'];
const NOTICE_OPENINGS = new Map([
  // Hipermercados y Plaza Elíptica: 11:00–21:00.
  ['1-2', ['Cobián Roffignac, 22', '11:00', '21:00']],
  ['1-151', ['A Xunqueira, s/n', '11:00', '21:00']],
  ['1-152', ['Alto do Castiñeiro, s/n', '11:00', '21:00']],
  ['1-160', ['Estatuto de Galicia, 34', '11:00', '21:00']],
  ['1-192', ['Carril das Flores, 14', '11:00', '21:00']],
  ['1-127', ['Ctra Tordesillas, Km62 P.C. Vista Alegre', '11:00', '21:00']],
  ['1-118', ['Autovía A-42 Km-60', '11:00', '21:00']],
  ['1-81', ['Fernández del Riego, s/n', '11:00', '21:00']],
  // Supermercados: 9:30–14:30.
  ['1-201', ['Manuel del Palacio, 6', '09:30', '14:30']],
  ['1-254', ['Loureiro Crespo, 40', '09:30', '14:30']],
  ['1-258', ['José Regojo, 8', '09:30', '14:30']],
  ['1-20', ['Ramón González, 33', '09:30', '14:30']],
  ['1-111', ['Covadonga, 1', '09:30', '14:30']],
  ['1-249', ['Alcalá, 80', '09:30', '14:30']],
  ['1-91', ['Barrioncillo, 12', '09:30', '14:30']],
]);

/** Fecha → tramo, para una tienda del aviso; null si no figura o cambió de dirección. */
export function noticeOpenings(externalId, address) {
  const notice = NOTICE_OPENINGS.get(externalId);
  if (!notice || clean(address) !== notice[0]) return null;
  const day = { opens: notice[1], closes: notice[2], opens_2: null, closes_2: null };
  return new Map(NOTICE_SUNDAYS.map((date) => [date, day]));
}

// ── Horario semanal ──────────────────────────────────────────────────────────

const TIME = /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/;
const none = (opens, closes) => opens === '00:00' && closes === '00:00';
const valid = (opens, closes) => TIME.test(opens) && TIME.test(closes) && opens < closes;

/** Mañana y tarde publicadas → tramos del día; null si no se entienden. */
export function parseDay(opens, closes, opens2, closes2) {
  if (!valid(opens, closes)) return null;
  if (none(opens2, closes2)) return { opens, closes, opens_2: null, closes_2: null };
  if (!valid(opens2, closes2) || opens2 <= closes) return null;
  return { opens, closes, opens_2: opens2, closes_2: closes2 };
}

/**
 * Ficha → { weekdays, sunday } (`sunday: null` = no abre). El mismo horario vale
 * de lunes a sábado. null si el texto publicado no se puede interpretar.
 */
export function parseWeek(row) {
  const weekdays = parseDay(row.openingHourMorning, row.closingHourMorning, row.openingHourAfternoon, row.closingHourAfternoon);
  if (!weekdays || typeof row.isOpenOnSunday !== 'boolean') return null;
  if (!row.isOpenOnSunday) return { weekdays, sunday: null };
  const sunday = parseDay(row.openingHourSundayMorning, row.closingHourSundayMorning,
    row.openingHourSundayAfternoon, row.closingHourSundayAfternoon);
  return sunday && { weekdays, sunday };
}

/**
 * Filas de `store_hours` desde el lunes de la semana hasta `days` días después de
 * `today`. Sin fila: festivos nacionales y autonómicos, y domingos de diciembre
 * de las tiendas que no abren en domingo (puede haber aperturas autorizadas).
 */
export function buildStoreHours({ externalId, week, postalCode, today, days, syncedAt, openings = null }) {
  const rows = [];
  const base = { chain: CHAIN, external_id: externalId, special_code: 'WEEKLY', source_date: today, synced_at: syncedAt };
  const end = addDays(today, days);
  for (let date = addDays(today, 1 - weekday(today)); date < end; date = addDays(date, 1)) {
    const announced = openings?.get(date);
    if (announced) {
      rows.push({ ...base, date, status: 'open', ...announced, special_code: 'NOTICE' });
      continue;
    }
    if (isPossibleHoliday(date, postalCode)) continue;
    const sunday = weekday(date) === 7;
    const hours = sunday ? week.sunday : week.weekdays;
    if (hours) rows.push({ ...base, date, status: 'open', ...hours });
    else if (date.slice(5, 7) !== '12') rows.push({ ...base, date, status: 'closed', ...EMPTY });
  }
  return rows;
}

// ── Directorio ───────────────────────────────────────────────────────────────

/** Ficha → { store, fixed } o { reason } cuando no se puede cargar. */
export function normalizeStore(row, types, { today, syncedAt }) {
  const externalId = `${row.codEnt}-${row.codSubent}`;
  const address = clean(row.address);
  const city = clean(row.locality);
  const province = clean(row.province).toLocaleUpperCase('es');
  const postalCode = clean(row.postalCode);
  if (!Number.isInteger(row.codEnt) || !Number.isInteger(row.codSubent) || !address || !city || !province
    || !/^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(postalCode)) return { reason: 'datos' };
  const location = locate(externalId, address, row);
  const phone = clean(row.phone).replace(/\s/g, '');
  const services = [row.hasDelivery === true && 'entrega_a_domicilio', row.isOnlineEnabled === true && 'compra_online'].filter(Boolean);
  return {
    fixed: location?.fixed ?? false,
    store: {
      chain: CHAIN,
      external_id: externalId,
      country: 'ES',
      name: null,
      format: FORMATS.has(types[externalId]) ? types[externalId] : null,
      address,
      postal_code: postalCode,
      city,
      province,
      latitude: location?.latitude ?? null,
      longitude: location?.longitude ?? null,
      phone: /^[6-9]\d{8}$/.test(phone) ? phone : null,
      has_parking: typeof row.hasParking === 'boolean' ? row.hasParking : null,
      has_ready_meals: null,
      opened_on: null,
      services: services.length ? services : null,
      store_url: null,
      published: true,
      retired_at: null,
      source_url: SOURCE,
      source_date: today,
      synced_at: syncedAt,
    },
  };
}

/** `rows`: `hydra:member` de la API; `types`: «codEnt-codSubent» → formato. */
export function buildDirectory(rows, types, { today, syncedAt, days = 42 }) {
  const spain = rows.filter((row) => row.country === 'ES');
  const selected = spain.filter((row) => types[`${row.codEnt}-${row.codSubent}`] !== 'cash_carry');
  const stores = [];
  const hours = [];
  const issues = [];
  const corrected = [];
  const unlocated = [];
  const unparsed = [];
  const untyped = [];
  let rejected = 0;
  const seen = new Set();
  for (const row of selected) {
    const label = `${row.codEnt}-${row.codSubent} ${clean(row.locality)}`;
    const { store, fixed } = normalizeStore(row, types, { today, syncedAt });
    if (!store || seen.has(store.external_id)) {
      rejected += 1;
      issues.push(`${label} rechazada: ${clean(row.postalCode)} ${clean(row.address)}`);
      continue;
    }
    seen.add(store.external_id);
    stores.push(store);
    if (fixed) corrected.push(label);
    if (store.latitude === null) unlocated.push(label);
    if (store.format === null) untyped.push(label);
    const week = parseWeek(row);
    if (!week) {
      unparsed.push(label);
      continue;
    }
    hours.push(...buildStoreHours({
      externalId: store.external_id, week, postalCode: store.postal_code, today, days, syncedAt,
      openings: noticeOpenings(store.external_id, store.address),
    }));
  }
  return {
    total: selected.length, excluded: spain.length - selected.length, abroad: rows.length - spain.length,
    stores, hours, issues, corrected, unlocated, unparsed, untyped, rejected,
  };
}

// Evita que una lectura incompleta o un cambio de formato pisen el directorio.
export function assertDirectory(directory, { today, minStores = 225, previousCount = 0 } = {}) {
  const { total, stores, hours, unlocated, unparsed, untyped, rejected } = directory;
  if (stores.length < minStores) throw new Error(`solo ${stores.length} tiendas (minimo ${minStores})`);
  if (rejected > Math.max(1, total * 0.02)) throw new Error(`${rejected} tiendas rechazadas`);
  if (unlocated.length > total * 0.03) throw new Error(`${unlocated.length} tiendas sin coordenadas`);
  if (unparsed.length > total * 0.03) throw new Error(`${unparsed.length} horarios ilegibles`);
  if (untyped.length > total * 0.05) throw new Error(`${untyped.length} tiendas sin formato`);
  const upcoming = new Set(hours.filter((row) => row.date >= today).map((row) => row.external_id)).size;
  if (upcoming < stores.length * 0.95) throw new Error(`solo ${upcoming} tiendas con horario desde ${today}`);
  const required = Math.ceil(previousCount * 0.98);
  if (stores.length < required) throw new Error(`${stores.length} tiendas frente a ${previousCount} publicadas (minimo ${required})`);
}
