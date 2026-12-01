// The locator's public, compact JSON. Never execute remote JavaScript.
import { createHash } from 'node:crypto';
import { PROVINCIAS } from '../../src/data/provincias.js';
import { cityName, isHoliday as catalanHoliday } from './caprabo-stores.mjs';
import { decode } from './eroski-stores.mjs';

export const CHAIN = 'condis';
export const SOURCE_URL = 'https://www.condis.es/nuestras-tiendas/';
export const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const clean = (s) => decode(s).replace(/[’´]/g, "'").replace(/\s+/g, ' ').trim();
const key = (s) => clean(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const FORMATS = new Set(['condis', 'condis-express', 'condisshop', 'condislife', 'condis-el-teu-super', 'condislife-el-teu-super', 'condisline']);
const SECTION_TAGS = { 'Carnicería': 'carniceria', 'Charcutería': 'charcuteria', 'Frutería': 'fruta_y_verdura', 'Panadería': 'panaderia', 'Pescadería': 'pescaderia' };
const SERVICE_TAGS = { 'Acceso adaptado': 'accesibilidad', 'Servicio a domicilio': 'entrega_a_domicilio', 'Recogida Condisline': 'click_collect', 'Encargos': 'encargos', 'Encargos de pescado': 'encargos_de_pescado', 'CityPaq': 'citypaq', 'Cierre a mediodía': null, 'Parking gratuito': null, 'Condis Go': 'condis_go' };
const CITY_ALIASES = { bellaterra: 'Cerdanyola del Vallès', valldoreix: 'Sant Cugat del Vallès', 'segur de calafell': 'Calafell', 'la pineda': 'Vila-seca', 'el pont de vilomara': 'El Pont de Vilomara i Rocafort', 'torroella de montgri': 'Torroella de Montgrí', moia: 'Moià', 'santa maria palautordera': 'Santa Maria de Palautordera', 'bigues i riells': 'Bigues i Riells del Fai' };

export function parseConfig(html) {
  const match = /data-stores-finder\s+data-config="([^"]+)"/.exec(html);
  if (!match) throw new Error('Condis: no hay configuración del localizador');
  const config = JSON.parse(decode(match[1]));
  const url = new URL(config.src, SOURCE_URL);
  if (url.origin !== new URL(SOURCE_URL).origin || !url.pathname.startsWith('/wp-content/uploads/condis/') || !url.pathname.endsWith('.json')) throw new Error('Condis: fuente inesperada');
  for (const [field, tags] of [['sections', SECTION_TAGS], ['services', SERVICE_TAGS]]) {
    if (!Array.isArray(config[field]) || !config[field].length || config[field].some((label) => !Object.hasOwn(tags, label))) throw new Error(`Condis: ${field} desconocidos`);
  }
  return { ...config, src: url.href };
}

// Synthetic identity, independent of list position, brand, phone and coordinates.
// Address/CP corrections deliberately require reconciliation (not fuzzy matching).
export const identity = (cp, address) => `addr_${createHash('sha256').update(`${cp}|${key(address)}`).digest('hex').slice(0, 24)}`;
const EMPTY = { opens: null, closes: null, opens_2: null, closes_2: null };
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/;
export function parseHours(raw) {
  const text = clean(raw);
  if (!text) return null;
  if (/^cerrado(?: todo el d[ií]a)?$/i.test(text)) return { status: 'closed', ...EMPTY };
  const parts = text.split(/\s*·\s*/);
  if (parts.length > 2) throw new Error(`Condis: demasiados tramos: ${text}`);
  const ranges = [];
  for (const part of parts) {
    if (/^cerrado$/i.test(part)) continue;
    const match = /^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/.exec(part);
    if (match) { match[1] = match[1].padStart(5, '0'); match[2] = match[2].padStart(5, '0'); }
    if (!match || !TIME.test(match[1]) || !TIME.test(match[2]) || match[1] === '24:00' || match[1] === match[2]) throw new Error(`Condis: horario ilegible: ${text}`);
    ranges.push(match.slice(1));
  }
  if (!ranges.length || (ranges.length === 2 && !(ranges[0][0] < ranges[0][1] && ranges[0][1] < ranges[1][0] && ranges[1][0] < ranges[1][1]))) throw new Error(`Condis: tramos incoherentes: ${text}`);
  return { status: 'open', ...EMPTY, opens: ranges[0][0], closes: ranges[0][1], opens_2: ranges[1]?.[0] ?? null, closes_2: ranges[1]?.[1] ?? null };
}

// CAIB calendars: /sites/calendarilaboral/es/aao_2026/ and aao_2027/.
// Include Sunday holidays too; a labour calendar is not an opening permission.
export function isHoliday(date, cp) {
  if (cp.slice(0, 2) !== '07') return catalanHoliday(date, cp);
  const year = date.slice(0, 4);
  const days = { 2026: '01-01 01-06 03-01 04-02 04-03 04-06 05-01 08-15 10-12 11-01 12-06 12-08 12-25 12-26', 2027: '01-01 01-06 03-01 03-25 03-26 03-29 05-01 08-15 10-12 11-01 12-06 12-08 12-25 12-26' }[year];
  // Menorca's island holiday. Local holidays remain unconfirmed.
  return !days || days.split(' ').includes(date.slice(5)) || date.endsWith('-01-17');
}

function labels(mask, values) {
  if (!Number.isInteger(mask) || mask < 0 || mask >= 2 ** values.length) throw new Error('Condis: indicadores desconocidos');
  return values.filter((_, i) => mask & (1 << i));
}

export function buildDirectory(data, config, { today, syncedAt, days = 42 }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || new Date(`${today}T12:00Z`).toISOString().slice(0, 10) !== today || !Number.isInteger(days) || days < 7 || days > 60) throw new Error('Condis: fechas inválidas');
  for (const field of ['stores', 'places', 'brands', 'zones']) if (!Array.isArray(data[field]) || !data[field].length) throw new Error(`Condis: falta ${field}`);
  if (data.brands.some((brand) => !FORMATS.has(brand))) throw new Error('Condis: nueva enseña pendiente de revisar');
  const groups = new Map(), excluded = [], stores = [], hours = [], issues = [];
  for (const row of data.stores) {
    if (!Array.isArray(row) || row.length !== 13 || !data.zones[row[0]] || !data.places[row[1]] || !data.brands[row[2]]) throw new Error('Condis: registro incompatible');
    const cp = clean(row[4]), address = clean(row[5]), brand = data.brands[row[2]];
    if (/^AD\d{3}$/.test(cp)) { excluded.push({ reason: 'andorra', cp, address }); continue; }
    if (brand === 'condisline') { excluded.push({ reason: 'condisline', cp, address }); continue; }
    if (!/^(07|08|17|25|43)\d{3}$/.test(cp) || !address || typeof row[11] !== 'number' || typeof row[12] !== 'number' || !Number.isFinite(row[11]) || !Number.isFinite(row[12]) || row[11] < 39 || row[11] > 43 || row[12] < 0 || row[12] > 4.5) throw new Error(`Condis: ubicación inválida: ${cp} ${address}`);
    const id = identity(cp, address);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(row);
  }
  for (const [id, rows] of groups) {
    // Do not pick a phone, coordinate or schedule arbitrarily from conflicts.
    if (rows.length !== 1) { excluded.push(...rows.map((r) => ({ reason: 'duplicate_address', cp: clean(r[4]), address: clean(r[5]), row: r }))); continue; }
    const row = rows[0], cp = clean(row[4]), address = clean(row[5]);
    const weekly = Array.isArray(row[6]) ? row[6] : Array(7).fill(row[6]);
    if (weekly.length !== 7) throw new Error(`Condis ${id}: semana incompleta`);
    const parsed = weekly.map((raw, day) => {
      try { return parseHours(raw); }
      catch (error) { issues.push({ id, day, raw, reason: error.message }); return null; }
    });
    const services = labels(row[10], config.services), sections = labels(row[9], config.sections);
    const rawPhone = clean(row[8]).replace(/^\+34/, '').replace(/\s/g, '');
    if (rawPhone && !/^[6789]\d{8}$/.test(rawPhone)) throw new Error(`Condis ${id}: teléfono inválido`);
    // These repeated numbers are not verified as store-specific. Keep their
    // source value for review, but do not publish them as a local phone.
    const phone = ['900167167', '935653400'].includes(rawPhone) ? null : rawPhone || null;
    const city = CITY_ALIASES[key(data.places[row[1]])] ?? cityName(data.places[row[1]]);
    stores.push({ chain: CHAIN, external_id: id, country: 'ES', name: clean(row[7]), format: data.brands[row[2]].replaceAll('-', '_'),
      address, address_extra: null, postal_code: cp, city, province: PROVINCIAS[cp.slice(0, 2)], latitude: row[11], longitude: row[12], phone,
      has_parking: services.includes('Parking gratuito'), has_ready_meals: null, opened_on: null,
      services: [...sections.map((s) => SECTION_TAGS[s]), ...services.map((s) => SERVICE_TAGS[s]).filter(Boolean)],
      status: null, status_from: null, status_to: null, published: true, retired_at: null,
      source_url: config.src, source_date: today, synced_at: syncedAt, store_url: SOURCE_URL,
      hours_text: { weekly, phone: rawPhone, identity: 'sha256(postal_code|normalized_address), first 24 hex' } });
    const monday = addDays(today, -(new Date(`${today}T12:00Z`).getUTCDay() + 6) % 7);
    for (let date = monday; date < addDays(today, days); date = addDays(date, 1)) {
      const usual = parsed[(new Date(`${date}T12:00Z`).getUTCDay() + 6) % 7];
      if (!usual || isHoliday(date, cp)) continue;
      hours.push({ chain: CHAIN, external_id: id, date, ...usual, special_code: 'WEEKLY', source_date: today, synced_at: syncedAt });
    }
  }
  return { stores, hours, excluded, issues };
}

export function assertDirectory(dir, { minStores = 740, previousCount = 0, previousIds = [] } = {}) {
  if (dir.stores.length < Math.max(minStores, previousCount * 0.98)) throw new Error(`Condis: directorio incompleto (${dir.stores.length})`);
  const ids = new Set(dir.stores.map((s) => s.external_id));
  if (ids.size !== dir.stores.length || new Set(dir.hours.map((h) => `${h.external_id}|${h.date}`)).size !== dir.hours.length) throw new Error('Condis: identidades duplicadas');
  if (previousIds.filter((id) => !ids.has(id)).length > previousIds.length * 0.02) throw new Error('Condis: demasiadas identidades cambiadas; conciliar direcciones antes de retirar tiendas');
  if (new Set(dir.hours.map((h) => h.external_id)).size < dir.stores.length * 0.9) throw new Error('Condis: faltan horarios');
  if (dir.excluded.filter((r) => r.reason === 'duplicate_address').length > 20) throw new Error('Condis: demasiados conflictos de dirección');
  if (dir.issues.length > dir.stores.length * 0.07) throw new Error('Condis: demasiados horarios ilegibles');
}
