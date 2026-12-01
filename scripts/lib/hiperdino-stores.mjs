// The official public locator is HTML. Never execute its embedded JavaScript.
import { PROVINCIAS } from '../../src/data/provincias.js';
export const SOURCE = 'https://www.hiperdino.es/tiendas/';
export const CHAIN = 'hiperdino';
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const text = (s = '') => s.replace(/<[^>]*>/g, ' ').replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (_, v) => {
  if (v[0] === '#') return String.fromCodePoint(v[1].toLowerCase() === 'x' ? parseInt(v.slice(2), 16) : Number(v.slice(1)));
  return { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }[v.toLowerCase()];
}).replace(/\s+/g, ' ').trim();
export function listing(html) {
  const ids = [...html.matchAll(/class="tienda__item tienda-(\d+)"/g)].map((m) => m[1]);
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error('HiperDino: listado vacío o duplicado');
  const pages = Math.max(1, ...[...html.matchAll(/tiendas\/index\/result\/\?[^"<>]*\bp=(\d+)/g)].map((m) => Number(m[1])));
  return { ids, pages };
}
export function detail(html, id) {
  const section = html.split('page-corporate__tiendas')[1]?.split('</section>')[0];
  if (!section || !section.includes(`tienda-${id}"`)) throw new Error(`HiperDino ${id}: ficha incorrecta`);
  const paragraphs = [...section.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => text(m[1]));
  const value = (icon) => text(section.match(new RegExp(`icon-${icon}[\\s\\S]*?<\\/span>([\\s\\S]*?)<\\/p>`))?.[1] ?? '');
  return { id, name: text(section.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1]),
    address: value('location-pin'), hours: value('clock'), phone: value('contact'),
    lat: section.match(/data-lat="([^"]*)"/)?.[1] ?? '', lon: section.match(/data-lon="([^"]*)"/)?.[1] ?? '',
    sections: paragraphs.find((p) => /^Secciones especiales:/i.test(p))?.split(':').slice(1).join(':').trim() ?? '',
    services: paragraphs.find((p) => /^Otros se[rv]v?icios:/i.test(p))?.split(':').slice(1).join(':').trim() ?? '',
  };
}
const CITIES = {
  '35|arguineguin': 'Mogán', '35|puerto rico': 'Mogán', '35|puerto de mogan': 'Mogán',
  '35|corralejo': 'La Oliva', '35|oliva': 'La Oliva', '35|morrojable': 'Pájara',
  '35|vecindario': 'Santa Lucía de Tirajana', '35|castillo del romeral': 'San Bartolomé de Tirajana',
  '35|costa teguise': 'Teguise', '35|playa blanca': 'Yaiza', '35|puerto calero': 'Yaiza',
  '35|guia': 'Santa María de Guía', '35|la aldea': 'La Aldea de San Nicolás', '35|el batan': 'Las Palmas de Gran Canaria',
  '38|los cristianos': 'Arona', '38|costa del silencio': 'Arona', '38|costa adeje': 'Adeje',
  '38|la laguna': 'San Cristóbal de La Laguna', '38|la paz': 'Puerto de la Cruz',
  '38|la restinga': 'El Pinar de El Hierro', '38|taibique': 'El Pinar de El Hierro',
  '38|fuencaliente': 'Fuencaliente de La Palma',
  '38|santa cruz de tenerife': 'Santa Cruz de Tenerife',
  '38|icod de los vinos': 'Icod de los Vinos',
  '38|san cristobal de la laguna': 'San Cristóbal de La Laguna',
  '38|santa cruz de la palma': 'Santa Cruz de La Palma',
  '07|can picafort': 'Santa Margalida', '07|puerto de alcudia': 'Alcúdia', '07|puerto alcudia': 'Alcúdia',
  '07|rotes velles': 'Calvià', '07|peguera': 'Calvià', '07|magalluf': 'Calvià', '07|torrenova': 'Calvià',
  "07|cala'dor": 'Santanyí', '07|playa de palma': 'Palma',
};
export function addressParts(raw, id) {
  const match = /^(.*),\s*(\d{5})\s*,?\s*(.+)$/.exec(text(raw));
  if (!match || !PROVINCIAS[match[2].slice(0, 2)]) return null; // Outside Spain is excluded.
  const [, address, cp, cityText] = match;
  const locality = cityText.split(/\s+-\s+/)[0].split(',')[0].trim();
  let city = CITIES[`${cp.slice(0, 2)}|${fold(locality)}`] ?? locality;
  // Official locality on this particular street incorrectly says Santa Cruz.
  if (id === '346' && cp === '38639') city = 'San Miguel de Abona';
  return { address, cp, city, locality };
}
const DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
export function parseWeek(raw) {
  const s = fold(raw).replace(/\b(?:de|las|los)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const week = Array(7).fill(null);
  const issues = [];
  const pattern = /((?:lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)(?:\s*(?:a|y|,)\s*(?:lunes|martes|miercoles|jueves|viernes|sabados?|domingos?))*(?:\s+y\s+festivos)?)[\s:,-]*(\d{1,2}[:.]\d{2})\s*h?\s*(?:-|a|hasta)\s*(\d{1,2}[:.]\d{2})\s*h?/g;
  let m, matched = '';
  while ((m = pattern.exec(s))) {
    matched += m[0];
    const time = (v) => v.replace('.', ':').padStart(5, '0');
    const opens = time(m[2]), closes = time(m[3]);
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(opens) || !/^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/.test(closes) || opens >= closes) throw new Error(`Horario inválido: ${raw}`);
    const names = [...m[1].matchAll(/lunes|martes|miercoles|jueves|viernes|sabados?|domingos?/g)].map((d) => DAYS.indexOf(d[0].replace(/s$/, (v) => d[0] === 'sabados' || d[0] === 'domingos' ? '' : v)));
    const indices = /\sa\s/.test(m[1]) && names.length === 2 ? Array.from({ length: names[1] - names[0] + 1 }, (_, i) => names[0] + i) : names;
    for (const day of indices) {
      if (day < 0 || week[day]) throw new Error(`Días ambiguos: ${raw}`);
      week[day] = { opens, closes, opens_2: null, closes_2: null };
    }
  }
  const remainder = s.replace(pattern, '').replace(/\by\b/g, '').replace(/[\s,.;:/-]/g, '');
  if (!matched || remainder) { issues.push(`Horario sin interpretar: ${raw}`); return { week: Array(7).fill(null), issues }; }
  return { week, issues };
}
// BOE-A-2025-21667 / BOE-A-2026-21254. Holidays are unknown, never closures.
const HOLIDAYS = {
  2026: { common: '01-01 01-06 04-02 04-03 05-01 08-15 10-12 11-01 12-06 12-08 12-25', cn: '05-30 11-02', ba: '03-01 03-02 04-06 12-26' },
  2027: { common: '01-01 01-06 03-25 03-26 05-01 08-15 10-12 11-01 12-06 12-08 12-25', cn: '05-30 08-16', ba: '03-01 03-29' },
};
export function isHoliday(date, cp) {
  const calendar = HOLIDAYS[date.slice(0, 4)];
  if (!calendar) return true;
  const md = date.slice(5);
  // Include insular festivities conservatively across their province. Local
  // holidays remain unconfirmed; do not infer specific festive openings.
  const island = cp.startsWith('35') ? '09-08 09-15 09-18 09-17' : cp.startsWith('38') ? '02-02 08-05 09-24 09-25 10-05 10-04' : '';
  return `${calendar.common} ${cp.startsWith('07') ? calendar.ba : calendar.cn} ${island}`.split(' ').includes(md)
    || (date === '2026-12-07' && !cp.startsWith('07'));
}
const TAGS = {
  ecologico: 'organic_products', gourmet: 'gourmet', bodega: 'bodega',
  'perfumeria especializada': 'perfumeria', 'perfumeria asistida': 'perfumeria',
  'reparto a domicilio': 'entrega_a_domicilio', 'servicio a domicilio': 'entrega_a_domicilio', 'servicios a domicilio': 'entrega_a_domicilio', 'click and collect': 'click_collect',
  perfumeria: 'perfumeria', parafarmacia: 'parafarmacia', 'carnes premium': 'carne_premium', 'corner de jamon': 'corner_jamon',
  'maquina exprimidora de zumo de naranja': 'zumo_natural', 'maquina de zumo de naranja natural': 'zumo_natural',
  'maquina exprimidora de zumo': 'zumo_natural', 'maquina de cafe': 'maquina_cafe', 'zona de ocio': 'zona_de_juegos', prensa: 'prensa',
  'wifi': 'wifi_gratis', 'wifi gratis': 'wifi_gratis',
};
export function buildDirectory(raw, { today, syncedAt, days = 42 }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || addDays(today, 0) !== today || !Number.isInteger(days) || days < 7 || days > 60) throw new Error('Fechas inválidas');
  const stores = [], hours = [], excluded = [], issues = [], ids = new Set();
  for (const row of raw) {
    const id = String(row.id);
    if (!/^\d+$/.test(id) || ids.has(id)) throw new Error(`ID inválido o duplicado: ${id}`);
    ids.add(id);
    if (!/^(hiperdino|superdino)\b/i.test(row.name) || /\bonline\b|distribucion/.test(fold(row.name))) { excluded.push(id); continue; }
    const location = addressParts(row.address, id);
    if (!location) throw new Error(`${id}: dirección española sin interpretar: ${row.address}`);
    const { cp, city, locality, address } = location;
    // HiperDino's Spanish retail network is currently Canary Islands/Mallorca.
    if (!['35', '38', '07'].includes(cp.slice(0, 2))) { excluded.push(id); continue; }
    let latitude = Number(row.lat), longitude = Number(row.lon);
    if (!row.lat || !row.lon || (latitude === 0 && longitude === 0)) latitude = longitude = null;
    else if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || (cp.startsWith('07')
      ? latitude < 38 || latitude > 41 || longitude < 1 || longitude > 5
      : latitude < 27 || latitude > 30 || longitude < -19 || longitude > -13)) {
      issues.push(`${id}: coordenadas de origen inválidas; se usa la dirección`);
      latitude = longitude = null;
    }
    const { week, issues: hourIssues } = parseWeek(row.hours);
    issues.push(...hourIssues.map((i) => `${id}: ${i}`));
    const phones = [...row.phone.matchAll(/(?:\+34\s*)?([6789](?:[ .-]*\d){8})/g)].map((m) => m[1].replace(/\D/g, ''));
    const tags = `${row.sections},${row.services}`.split(/,|\s+y\s+/i).map((s) => fold(text(s)).replace(/\.$/, '')).filter(Boolean);
    const services = [...new Set(tags.map((t) => TAGS[t]).filter(Boolean))];
    const base = { chain: CHAIN, external_id: id, source_date: today, synced_at: syncedAt };
    stores.push({ ...base, country: 'ES', name: row.name, format: /express/i.test(row.name) ? 'express' : /^superdino/i.test(row.name) ? 'superdino' : 'hiperdino',
      address, address_extra: locality === city ? null : locality, postal_code: cp, city, province: PROVINCIAS[cp.slice(0, 2)], latitude, longitude,
      phone: phones.find((p) => p !== '900230230') ?? phones[0] ?? null,
      has_parking: tags.some((t) => ['aparcamiento', 'parking'].includes(t)) ? true : null,
      has_ready_meals: tags.includes('comidas preparadas para llevar') ? true : null,
      services: services.length ? services : null, opened_on: null, status: null, status_from: null, status_to: null,
      published: true, retired_at: null, source_url: SOURCE, store_url: `${SOURCE}index/detail/id/${id}/`,
      hours_text: { text: row.hours, weekly: week, phones, sections: row.sections, services: row.services, locality, timezone: cp.startsWith('07') ? 'Europe/Madrid' : 'Atlantic/Canary' } });
    const monday = addDays(today, -(new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7);
    for (let date = monday; date < addDays(today, days); date = addDays(date, 1)) {
      if (isHoliday(date, cp)) continue;
      const day = week[(new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7];
      if (day) hours.push({ ...base, date, status: 'open', ...day, special_code: 'WEEKLY' });
    }
  }
  return { stores, hours, excluded, issues };
}
export function assertDirectory(dir, { minStores = 280, previousCount = 0 } = {}) {
  if (dir.stores.length < Math.max(minStores, previousCount * 0.98)) throw new Error(`Directorio incompleto: ${dir.stores.length}`);
  if (new Set(dir.hours.map((h) => h.external_id)).size < dir.stores.length * 0.9) throw new Error('Faltan horarios en más del 10 % de tiendas');
  if (dir.stores.some((s) => s.country !== 'ES' || s.latitude === 0 || s.longitude === 0)) throw new Error('País o coordenadas incorrectos');
}
