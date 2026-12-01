// Official Uberall data served by Ametller's own storefront. No raw records or
// contact details are retained: phone is deliberately always null.
export const CHAIN = 'ametller';
export const SOURCE_URL = 'https://www.ametllerorigen.com/es/tiendas-ametller-origen';
export const API_URL = 'https://www.ametllerorigen.com/api/uberall/locations';
const PROVINCES = { '08': 'Barcelona', '17': 'Girona', '25': 'Lleida', '43': 'Tarragona' };
const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const fold = (value) => clean(value).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const addDays = (iso, count) => {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
};
function dateOnly(value) {
  if (value == null || value === '') return null;
  const date = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || addDays(date, 0) !== date) throw new Error('fecha inválida');
  return date;
}
export const isSpanishShop = (row) => row.country === 'ES' && !/parking|parquing/.test(fold(row.name));
const TAGS = {
  parking: 'parking', carnisseria: 'carniceria', formatgeria: 'queseria',
  'forn de pa': 'panaderia', fleca: 'panaderia', peixateria: 'pescaderia',
  sushi: 'sushi', 'sushi fresco para llevar': 'sushi', xarcuteria: 'charcuteria',
  'fruta de temporada': 'fruta_y_verdura', 'verdura de temporada': 'fruta_y_verdura',
  'lacteos y huevos': 'lacteos_y_huevos', 'productos veggie': 'productos_vegetales',
  cava: 'bodega', 'vernut y aperitivos': 'bodega', 'vino blanco': 'bodega',
  'vino rosado': 'bodega', 'vino tinto': 'bodega', 'vinto tinto': 'bodega',
};
function attributes(row) {
  return new Map((row.attributes ?? []).map((a) => [a.externalId, a.value]));
}
function services(row, attrs) {
  const tags = new Set();
  for (const service of row.services ?? []) {
    const name = fold(service.title ?? service.name);
    if (!TAGS[name]) throw new Error(`servicio desconocido: ${name}`);
    tags.add(TAGS[name]);
  }
  for (const [key, tag] of [
    ['has_delivery', 'entrega_a_domicilio'], ['has_in_store_pickup', 'click_collect'],
    ['has_wheelchair_accessible_entrance', 'wheelchair'], ['has_restroom', 'customer_toilet'],
    ['sells_organic_products', 'organic_products'], ['serves_coffee', 'cafeteria'],
  ]) if (String(attrs.get(key)) === 'true') tags.add(tag);
  if (attrs.get('wi_fi') === 'free_wi_fi') tags.add('free_wi_fi');
  return [...tags].filter((tag) => tag !== 'parking').sort();
}
const empty = { opens: null, closes: null, opens_2: null, closes_2: null };
/** Missing hours mean unknown; explicit closure wins over published ranges. */
export function parseDay(day) {
  if (day.closed === true) return { status: 'closed', ...empty };
  if (day.closed != null && day.closed !== false) throw new Error('cierre inválido');
  if (!day.from1 && !day.to1 && !day.from2 && !day.to2) return { status: 'open', ...empty };
  const time = (value, closing = false) => {
    if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      if (closing && value === '24:00') return value;
      throw new Error('hora inválida');
    }
    return value;
  };
  const opens = time(day.from1), closes = time(day.to1, true);
  if (opens === closes) throw new Error('tramo vacío');
  let opens_2 = null, closes_2 = null;
  if (day.from2 || day.to2) {
    opens_2 = time(day.from2); closes_2 = time(day.to2, true);
    if (closes <= opens || opens_2 <= closes || closes_2 <= opens_2) throw new Error('tramos solapados');
  }
  return { status: 'open', opens, closes, opens_2, closes_2 };
}
export function buildHours(row, { today, syncedAt, days = 42 }) {
  if (!Array.isArray(row.openingHours) || !row.openingHours.length) throw new Error('sin horario semanal');
  const week = new Map();
  for (const day of row.openingHours) {
    const n = day.dayOfWeek === 0 ? 7 : day.dayOfWeek;
    if (!Number.isInteger(n) || n < 1 || n > 7 || week.has(n)) throw new Error('día semanal inválido o repetido');
    week.set(n, parseDay(day));
  }
  // The official locator renders an omitted Sunday as “Tancat”. Other omitted
  // weekdays remain unknown, rather than inventing an opening or a closure.
  if (!week.has(7)) week.set(7, { status: 'closed', ...empty });
  const special = new Map();
  for (const day of row.specialOpeningHours ?? []) {
    const date = dateOnly(day.date);
    if (!date || special.has(date)) throw new Error('fecha especial inválida o repetida');
    special.set(date, parseDay(day));
  }
  const opening = dateOnly(row.openingDate);
  const temporary = row.temporarilyClosed?.temporarilyClosed === true;
  const reopen = dateOnly(row.temporarilyClosed?.reopenDate);
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay() || 7;
  const monday = addDays(today, 1 - weekday);
  const dates = new Set(Array.from({ length: days }, (_, i) => addDays(monday, i)));
  for (const date of special.keys()) if (date >= monday && date <= addDays(today, 180)) dates.add(date);
  const result = [];
  for (const date of [...dates].sort()) {
    const isTemporary = temporary && date >= today && (!reopen || date < reopen);
    const notOpened = opening && date < opening;
    const ordinary = date < addDays(monday, days);
    const day = isTemporary || notOpened ? { status: 'closed', ...empty }
      : special.get(date) ?? (ordinary ? week.get(new Date(`${date}T12:00:00Z`).getUTCDay() || 7) : null);
    if (!day) continue;
    result.push({ chain: CHAIN, external_id: String(row.id), date, ...day,
      special_code: isTemporary || notOpened ? 'TEMPORARY_CLOSING' : special.has(date) ? 'SPECIAL_HOURS' : null,
      source_date: today, synced_at: syncedAt });
  }
  return result;
}
export function buildDirectory(locations, { today, syncedAt, days = 42 }) {
  const stores = [], hours = [], ids = new Set();
  for (const row of locations.filter(isSpanishShop)) {
    try {
      const id = clean(row.id), cp = clean(row.zip), address = clean(row.streetAndNumber), city = clean(row.city);
      if (!/^\d+$/.test(id) || ids.has(id)) throw new Error('identificador inválido o repetido');
      ids.add(id);
      if (!address || !city || !/^\d{5}$/.test(cp) || !PROVINCES[cp.slice(0, 2)]) throw new Error('dirección inválida');
      if (typeof row.lat !== 'number' || typeof row.lng !== 'number' || !(row.lat > 40.4 && row.lat < 42.9 && row.lng > 0.1 && row.lng < 3.4)) throw new Error('coordenadas fuera de Cataluña');
      if (row.status !== 'ACTIVE') throw new Error('estado de publicación no reconocido');
      const attrs = attributes(row), tags = services(row, attrs);
      const parking = (row.services ?? []).some((s) => fold(s.title ?? s.name) === 'parking')
        || ['has_onsite_parking', 'has_parking_garage_free', 'has_parking_street_free'].some((key) => String(attrs.get(key)) === 'true');
      const ready = attrs.get('sells_food_prepared');
      const opening = dateOnly(row.openingDate);
      const temporary = row.temporarilyClosed?.temporarilyClosed === true;
      const reopen = dateOnly(row.temporarilyClosed?.reopenDate);
      stores.push({ chain: CHAIN, external_id: id, country: 'ES', address, postal_code: cp, city,
        province: PROVINCES[cp.slice(0, 2)], latitude: row.lat, longitude: row.lng,
        phone: null, has_parking: parking ? true : null,
        has_ready_meals: String(ready) === 'true' ? true : String(ready) === 'false' ? false : null,
        opened_on: opening, published: !opening || opening <= today, retired_at: null,
        source_url: `${API_URL}/${id}`, source_date: today, synced_at: syncedAt,
        services: tags, status: opening && opening > today ? 'new_opening' : temporary ? 'temp_closed' : 'open',
        status_from: opening && opening > today ? opening : null, status_to: temporary ? reopen : null,
        name: clean(row.name), format: null, address_extra: clean(row.addressExtra) || null,
        hours_text: null, store_url: SOURCE_URL });
      hours.push(...buildHours(row, { today, syncedAt, days }));
    } catch (error) { throw new Error(`Ametller ${row.id}: ${error.message}`); }
  }
  return { stores, hours, excluded: locations.length - stores.length };
}
export function assertDirectory(directory, { minStores = 140, previousCount = 0 } = {}) {
  const { stores, hours } = directory;
  const published = stores.filter((s) => s.published);
  if (published.length < Math.max(minStores, previousCount * 0.98)) throw new Error('directorio incompleto: cae el número de tiendas');
  if (stores.some((s) => s.phone !== null)) throw new Error('no se permiten teléfonos');
  const withHours = new Set(hours.map((h) => h.external_id));
  if (published.some((s) => !withHours.has(s.external_id))) throw new Error('tienda sin calendario');
}
