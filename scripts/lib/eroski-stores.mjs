// Directorio público de Eroski: páginas provinciales con JSON data-stores.
// El calendario se calcula desde la semana y los cierres explícitos. No se
// deducen aperturas extraordinarias de la ausencia de un cierre.
import { PROVINCIAS } from '../../src/data/provincias.js';

export const SOURCE = 'https://www.eroski.es/tiendas/buscador-de-tiendas/';
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
export const decode = (s) => String(s ?? '').replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (_, key) => {
  if (key.startsWith('#')) return String.fromCodePoint(key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1)));
  return { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }[key.toLowerCase()];
});
const text = (s) => decode(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
// Sin una apertura excepcional verificada, no extender el horario semanal a
// estas fechas. Los cierres explícitos sí se conservan.
const HOLIDAYS = new Set(['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25']);

export function provinceLinks(html) {
  return [...new Set([...html.matchAll(/href="(https:\/\/www\.eroski\.es\/tiendas\/buscador-de-tiendas\/[^/"?#]+\/)"/g)].map((m) => m[1]))].sort();
}

export function parseProvince(html) {
  const match = /\bdata-stores=(['"])([\s\S]*?)\1/.exec(html);
  if (!match) throw new Error('Página provincial sin data-stores');
  const rows = JSON.parse(decode(match[2]));
  if (!Array.isArray(rows) || !rows.length) throw new Error('Provincia sin tiendas');
  return rows;
}

export function isoDate(raw) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
  if (!m) throw new Error(`Fecha ilegible: ${raw}`);
  const date = `${m[3]}-${m[2]}-${m[1]}`;
  if (new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) !== date) throw new Error(`Fecha inválida: ${raw}`);
  return date;
}

export function parseHours(raw) {
  const value = text(Array.isArray(raw) ? raw.join(', ') : raw).toLowerCase();
  const empty = { opens: null, closes: null, opens_2: null, closes_2: null };
  if (value === 'cerrado') return { status: 'closed', ...empty };
  if (!/^\d{2}:\d{2}-\d{2}:\d{2}(?:,\s*\d{2}:\d{2}-\d{2}:\d{2})?$/.test(value)) return null;
  const parts = value.split(/,\s*/).map((p) => p.split('-'));
  if (parts.flat().some((t) => !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t) && t !== '24:00')) return null;
  if (parts.some(([a, b]) => a === b || a === '24:00')) return null;
  if (parts.length === 2 && !(parts[0][0] < parts[0][1] && parts[0][1] < parts[1][0] && parts[1][0] < parts[1][1])) return null;
  return { status: 'open', ...empty, opens: parts[0][0], closes: parts[0][1], opens_2: parts[1]?.[0] ?? null, closes_2: parts[1]?.[1] ?? null };
}

export function formatOf(raw) {
  const name = text(raw.store);
  if (/^EROSKI\/city\b/i.test(name)) return 'city';
  if (/^EROSKI\/center\b/i.test(name)) return 'center';
  for (const label of ['familia', 'aliprox', 'rapid', 'aprop', 'onda', 'economato']) if (name.toLowerCase().startsWith(`${label} `)) return label;
  if (/^EROSKI\b/.test(name)) return new URL(raw.permalink).pathname.includes('/hipermercado/') ? 'hipermercado' : 'supermercado';
  throw new Error(`Enseña desconocida: ${name}`);
}

export function buildDirectory(raw, { today, syncedAt, days = 35 }) {
  const stores = [], hours = [], excluded = [], issues = [];
  const ids = new Set();
  for (const row of raw) {
    const url = new URL(row.permalink);
    if (url.origin !== 'https://www.eroski.es') throw new Error('Fuente ajena al directorio');
    if (!/^\/localizador-de-tiendas\/(supermercado|hipermercado)\//.test(url.pathname) || url.pathname.includes('/gibraltar/')) {
      excluded.push(String(row.id)); continue;
    }
    const id = String(row.id), cp = text(row.zip), lat = Number(row.lat), lon = Number(row.lng);
    if (!/^\d+$/.test(id) || ids.has(id)) throw new Error(`ID inválido o duplicado: ${id}`);
    ids.add(id);
    if (!/^\d{5}$/.test(cp) || !PROVINCIAS[cp.slice(0, 2)] || !text(row.address) || !text(row.city)
      || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < 35 || lat > 44.5 || lon < -10 || lon > 5) throw new Error(`Ubicación inválida: ${id}`);
    const phone = text(row.phone).replace(/^\+34/, '').replace(/\D/g, '');
    const week = Array.from({ length: 7 }, (_, i) => parseHours(row[`horario${i + 1}`]));
    const closed = new Set(text(row.dias_cerrado).split(',').filter(Boolean).map((d) => isoDate(d.trim())));
    // Las excepciones libres requieren un parser específico; no sobrescribir
    // un aviso publicado con una semana genérica.
    const exception = text(Array.isArray(row.horario_exc) ? row.horario_exc.join(' ') : row.horario_exc);
    if (exception) throw new Error(`Horario excepcional pendiente de interpretar: ${id}: ${exception}`);
    const base = { chain: 'eroski', external_id: id, source_date: today, synced_at: syncedAt };
    stores.push({ ...base, country: 'ES', name: text(row.store), format: formatOf(row), address: text(row.address), address_extra: text(row.address2) || null,
      postal_code: cp, city: text(row.city), province: PROVINCIAS[cp.slice(0, 2)], latitude: lat, longitude: lon,
      phone: /^[6789]\d{8}$/.test(phone) ? phone : null, has_parking: null, has_ready_meals: null, opened_on: null,
      services: null, status: null, status_from: null, status_to: null, published: true, retired_at: null,
      source_url: SOURCE, store_url: url.href, hours_text: { weekdays: Array.from({ length: 7 }, (_, i) => row[`horario${i + 1}`]), holidays: [...closed].sort() } });
    for (let n = -6; n < days; n++) {
      const date = addDays(today, n), usual = week[(new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7];
      if (closed.has(date)) hours.push({ ...base, date, status: 'closed', opens: null, closes: null, opens_2: null, closes_2: null, special_code: usual?.status === 'closed' ? null : 'C' });
      else if (HOLIDAYS.has(date.slice(5)) || (date.endsWith('-12-26') && ['07', '08', '17', '25', '43'].includes(cp.slice(0, 2)))) continue;
      else if (usual) hours.push({ ...base, date, ...usual, special_code: null });
      else issues.push(`${id}/${date}: horario sin interpretar`);
    }
  }
  return { stores, hours, excluded, issues, horizon: addDays(today, days - 1) };
}

export function assertDirectory(dir, { minStores = 1050, previousCount = 0 } = {}) {
  if (dir.stores.length < Math.max(minStores, previousCount * 0.98)) throw new Error(`Directorio incompleto: ${dir.stores.length} tiendas`);
  if (dir.issues.length) throw new Error(`Hay ${dir.issues.length} horarios sin interpretar`);
  if (dir.hours.length < dir.stores.length * 7) throw new Error('Calendario incompleto');
}
