// Public official locator. Parse its configuration; never evaluate remote JS.
import { PROVINCIAS } from '../../src/data/provincias.js';
import { regionFromPostalCode } from '../../src/data/comparadorZonas.js';
import calendars from '../data/alcampo-holidays.json' with { type: 'json' };
export const CHAIN = 'alcampo';
export const SOURCE = 'https://store-locator.bckts.are.external.alcampo.es/';
export const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const fold = (v) => clean(v).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const addressKey = (v) => fold(v).replace(/\b(?:calle|carrer|c\.)\s*|\bc\//g, '').replace(/[^a-z0-9]/g, '');
const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v;
const EMPTY = { opens: null, closes: null, opens_2: null, closes_2: null };

/** Discard contact and computed open-now data before retaining any snapshot. */
export function sanitizeFeature(feature) {
  const p = feature.properties;
  if (feature.type !== 'Feature' || !p || feature.geometry?.type !== 'Point') throw new Error('Alcampo: registro incompatible');
  return { type: 'Feature', geometry: { type: 'Point', coordinates: feature.geometry.coordinates }, properties: {
    store_id: p.store_id, name: p.name, address: p.address, types: p.types,
    user_properties: { status: p.user_properties?.status },
    opening_hours: p.opening_hours, last_updated: p.last_updated,
  } };
}

export async function fetchDirectory(request = fetch) {
  const response = await request(`${SOURCE}js/config.js`);
  if (!response.ok) throw new Error(`Alcampo: configuración HTTP ${response.status}`);
  const config = await response.text();
  const key = config.match(/publicKey\s*=\s*['"](woos-[a-z\d-]+)['"]/i)?.[1];
  if (!key || !config.includes('https://api.woosmap.com/stores/search/')) throw new Error('Alcampo: configuración inesperada');
  const rows = [], ids = new Set();
  let pageCount;
  for (let page = 1; ; page++) {
    const url = new URL('https://api.woosmap.com/stores/search/');
    url.search = new URLSearchParams({ key, lat: '40.48036786670202', lng: '-3.707342732575055', limit: '100', page: String(page) });
    const result = await request(url, { headers: { Referer: SOURCE } });
    if (!result.ok) throw new Error(`Alcampo: listado HTTP ${result.status}`);
    const data = await result.json(), p = data.pagination;
    pageCount ??= p?.pageCount;
    if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 100 || p?.page !== page || p.pageCount !== pageCount
      || p.hasNext !== (page < pageCount) || !Array.isArray(data.features) || !data.features.length
      || data.features.length > 100 || (page < pageCount && data.features.length !== 100)) throw new Error('Alcampo: paginación incompleta o cambiante');
    for (const raw of data.features) {
      const feature = sanitizeFeature(raw), id = feature.properties.store_id;
      if (ids.has(id)) throw new Error('Alcampo: ID repetido entre páginas');
      ids.add(id); rows.push(feature);
    }
    if (page === pageCount) break;
  }
  return rows;
}

/** Woosmap usual/default/special and inclusive temporary closures. */
export function parseRanges(ranges) {
  if (!Array.isArray(ranges) || ranges.length > 2) throw new Error('Alcampo: tramos incompatibles');
  if (!ranges.length) return { status: 'closed', ...EMPTY };
  const parsed = ranges.map((r) => {
    if (r['all-day'] === true && Object.keys(r).length === 1) return ['00:00', '24:00'];
    if (Object.keys(r).some((k) => !['start', 'end'].includes(k)) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(r.start)
      || !/^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/.test(r.end) || r.start === r.end) throw new Error('Alcampo: hora inválida');
    return [r.start, r.end];
  });
  if (parsed.length === 2 && !(parsed[0][0] < parsed[0][1] && parsed[0][1] < parsed[1][0] && parsed[1][0] < parsed[1][1])) throw new Error('Alcampo: tramos solapados');
  return { status: 'open', ...EMPTY, opens: parsed[0][0], closes: parsed[0][1], opens_2: parsed[1]?.[0] ?? null, closes_2: parsed[1]?.[1] ?? null };
}

// National/regional BOE calendars: only the store's community applies. Keep
// national Sunday holidays too. Island/Aran dates are conservative within their
// province; all these dates stay unknown without an explicit dated override.
export function isPossibleHoliday(date, cp = '28001') {
  const year = date.slice(0, 4), md = date.slice(5), region = regionFromPostalCode(cp);
  const dates = calendars[year]?.regions[region];
  if (!dates) return true;
  if (dates.includes(md) || '01-01 01-06 05-01 08-15 10-12 11-01 12-06 12-08 12-25'.split(' ').includes(md)) return true;
  if (['ES-CT', 'ES-IB'].includes(region) && md === '12-26') return true;
  if (cp.startsWith('25') && md === '06-17') return true;
  const islands = cp.startsWith('35') ? `09-08 09-15 ${year === '2026' ? '09-18' : '09-17'}`
    : cp.startsWith('38') ? `02-02 08-05 09-24 ${year === '2026' ? '10-05' : '10-04'}` : '';
  return islands.split(' ').includes(md);
}

export function buildHours(raw = {}, { id, today, syncedAt, days = 42, cp = '28001' }) {
  if (Object.keys(raw).some((k) => !['timezone', 'usual', 'special', 'temporary_closure'].includes(k))) throw new Error(`${id}: reglas de horario desconocidas`);
  const usual = raw.usual ?? {}, special = raw.special ?? {}, closures = raw.temporary_closure ?? [];
  if (!usual || typeof usual !== 'object' || Array.isArray(usual) || !special || typeof special !== 'object' || Array.isArray(special) || !Array.isArray(closures)) throw new Error(`${id}: calendario inválido`);
  for (const [day, ranges] of Object.entries(usual)) {
    if (!/^[1-7]$|^default$/.test(day)) throw new Error(`${id}: día desconocido`);
    parseRanges(ranges);
  }
  for (const [date, ranges] of Object.entries(special)) {
    if (!validDate(date)) throw new Error(`${id}: fecha especial inválida`);
    parseRanges(ranges);
  }
  for (const c of closures) if (!validDate(c.start) || !validDate(c.end) || c.start > c.end) throw new Error(`${id}: cierre inválido`);
  const hours = [], monday = addDays(today, -(new Date(`${today}T12:00Z`).getUTCDay() + 6) % 7);
  for (let date = monday; date < addDays(today, days); date = addDays(date, 1)) {
    let day, code;
    if (closures.some((c) => date >= c.start && date <= c.end)) { day = parseRanges([]); code = 'TEMPORARY_CLOSING'; }
    else if (Object.hasOwn(special, date)) { day = parseRanges(special[date]); code = 'SPECIAL'; }
    else {
      if (!Object.keys(usual).length || isPossibleHoliday(date, cp)) continue;
      const weekday = new Date(`${date}T12:00Z`).getUTCDay() || 7;
      day = parseRanges(usual[weekday] ?? usual.default ?? []); code = 'WEEKLY';
    }
    hours.push({ chain: CHAIN, external_id: id, date, ...day, special_code: code, source_date: today, synced_at: syncedAt });
  }
  return hours;
}

export function buildDirectory(raw, { today, syncedAt, days = 42 }) {
  if (!validDate(today) || !Number.isInteger(days) || days < 7 || days > 60 || !Array.isArray(raw)) throw new Error('Alcampo: fechas o listado inválidos');
  const stores = [], hours = [], excluded = [], issues = [], candidates = [], seen = new Set();
  for (const feature of raw) {
    const { properties: p, geometry } = sanitizeFeature(feature), id = p.store_id;
    if (!/^(sup|hip|gas)_[a-z\d_]+$/.test(id) || seen.has(id)) throw new Error(`Alcampo: ID inválido o repetido ${id}`);
    seen.add(id);
    if (id.startsWith('gas_') || p.types?.includes('categories/gcid:gas_station')) { excluded.push({ id, reason: 'gas_station' }); continue; }
    if (p.address?.country_code !== 'ES') { excluded.push({ id, reason: 'outside_spain' }); continue; }
    if (!p.types?.some((t) => ['categories/gcid:supermarket', 'categories/gcid:hypermarket'].includes(t))) throw new Error(`${id}: tipo desconocido`);
    if (!/^(?:mi\s+)?alcampo\b|^supermercado\s+alcampo\b/i.test(clean(p.name))) { excluded.push({ id, reason: 'unconfirmed_banner' }); continue; }
    const cp = clean(p.address.zipcode), address = (p.address.lines ?? []).map(clean).filter(Boolean).join(', '), city = clean(p.address.city);
    const [lon, lat] = geometry.coordinates ?? [];
    if (!/^\d{5}$/.test(cp) || !PROVINCIAS[cp.slice(0, 2)] || !address || !city || !Number.isFinite(lat) || !Number.isFinite(lon)
      || (/^(35|38)/.test(cp) ? lat < 27 || lat > 30 || lon < -19 || lon > -13 : lat < 35 || lat > 44.5 || lon < -10 || lon > 5)) throw new Error(`${id}: ubicación inválida`);
    if ((cp === '08202' && fold(city) === 'barcelona') || fold(city) === 'asturias') { excluded.push({ id, reason: 'contradictory_city' }); continue; }
    const updated = Date.parse(p.last_updated);
    if (!Number.isFinite(updated) || updated > Date.parse(syncedAt) + 86400000 || Date.parse(`${today}T00:00Z`) - updated > 3 * 86400000) throw new Error(`${id}: fuente antigua o fecha inválida`);
    candidates.push({ p, id, cp, address, city, lat, lon });
  }
  // Do not select an arbitrary record when official identities overlap.
  // Both addresses and exact coordinates are checked, regardless of name.
  const groups = new Map(), duplicates = new Set();
  for (const c of candidates) for (const key of [`address:${c.cp}|${addressKey(c.address)}`, `geo:${c.lat}|${c.lon}`]) {
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c.id);
  }
  for (const ids of groups.values()) if (ids.length > 1) ids.forEach((id) => duplicates.add(id));
  for (const c of candidates.sort((a, b) => a.id.localeCompare(b.id))) {
    const { p, id, cp, address, lat, lon } = c;
    if (duplicates.has(id)) { excluded.push({ id, reason: 'ambiguous_duplicate' }); continue; }
    if (p.user_properties?.status !== 'OPEN') throw new Error(`${id}: nuevo estado pendiente de interpretar`);
    const cityAliases = { '38|los cristianos': 'Arona', '38|la laguna': 'San Cristóbal de La Laguna' };
    const city = cityAliases[`${cp.slice(0, 2)}|${fold(c.city)}`] ?? c.city;
    const timezone = /^(35|38)/.test(cp) ? 'Atlantic/Canary' : 'Europe/Madrid';
    const storeHours = buildHours(p.opening_hours, { id, cp, today, syncedAt, days });
    if (!storeHours.length) issues.push({ id, reason: 'no_hours' });
    stores.push({ chain: CHAIN, external_id: id, country: 'ES', name: clean(p.name),
      format: /^mi\s+alcampo\b/i.test(clean(p.name)) ? 'mi_alcampo' : null,
      address, address_extra: null, postal_code: cp, city, province: PROVINCIAS[cp.slice(0, 2)], latitude: lat, longitude: lon,
      phone: null, has_parking: null, has_ready_meals: null, opened_on: null, services: null,
      status: 'open', status_from: null, status_to: null, published: true, retired_at: null,
      source_url: SOURCE, store_url: `https://www.compraonline.alcampo.es/content/${id}`,
      source_date: today, synced_at: syncedAt,
      hours_text: { weekly: p.opening_hours?.usual ?? {},
        special: Object.fromEntries(Object.entries(p.opening_hours?.special ?? {}).filter(([date]) => date >= addDays(today, -6) && date < addDays(today, days))),
        temporary_closure: p.opening_hours?.temporary_closure ?? [], timezone, source_updated_at: p.last_updated } });
    hours.push(...storeHours);
  }
  return { stores, hours, excluded, issues };
}

export function assertDirectory(dir, { minStores = 450, previousIds = [] } = {}) {
  const ids = new Set(dir.stores.map((s) => s.external_id));
  if (dir.stores.length < Math.max(minStores, previousIds.length * 0.98) || ids.size !== dir.stores.length) throw new Error('Alcampo: cobertura insuficiente o identidades repetidas');
  if (previousIds.filter((id) => !ids.has(id)).length > previousIds.length * 0.02) throw new Error('Alcampo: demasiadas identidades retiradas');
  if (new Set(dir.hours.map((h) => h.external_id)).size < dir.stores.length * 0.9) throw new Error('Alcampo: cobertura horaria insuficiente');
  if (new Set(dir.hours.map((h) => `${h.external_id}|${h.date}`)).size !== dir.hours.length || dir.hours.some((h) => !ids.has(h.external_id))) throw new Error('Alcampo: horarios duplicados o huérfanos');
  if (dir.stores.some((s) => s.phone !== null) || /"(?:contact|phone|telephone|email)"\s*:/.test(JSON.stringify(dir.stores.map((s) => s.hours_text)))) throw new Error('Alcampo: datos de contacto no permitidos');
}
