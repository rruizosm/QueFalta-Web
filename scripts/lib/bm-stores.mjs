// Parse public HTML/JSON only. Never execute the locator's JavaScript.
import { PROVINCIAS } from '../../src/data/provincias.js';
export const CHAIN = 'bm';
export const SOURCE = 'https://www.bmsupermercados.es/buscador-tiendas.htm';
export const shopURL = (id) => `https://www.bmsupermercados.es/tienda-${id}.htm`;
export const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const ENTITIES = { nbsp: ' ', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', ordm: 'º', ordf: 'ª' };
export const text = (s = '') => s.replace(/<[^>]*>/g, ' ').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, key) => {
  if (key[0] === '#') return String.fromCodePoint(key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1)));
  const value = ENTITIES[key.toLowerCase()];
  return value == null ? all : key[0] === key[0].toUpperCase() ? value.toUpperCase() : value;
}).replace(/\s+/g, ' ').trim();
const title = (s) => s.toLocaleLowerCase('es').replace(/(^|[\s/(-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('es')).replace(/\b(De|Del|La|Las|Los|El|Y)\b/g, (w, offset) => offset ? w.toLowerCase() : w);
export function markers(html) {
  const match = html.match(/\bvar\s+marcadores\s*=\s*(\[[\s\S]*?\]);/);
  if (!match) throw new Error('BM: faltan marcadores');
  return JSON.parse(match[1].replace(/,\s*]/g, ']'));
}
export function listing(html) {
  const ids = [...new Set([...html.matchAll(/tienda-(\d+)\.htm/g)].map((m) => m[1]))];
  if (!ids.length || markers(html).length !== ids.length) throw new Error('BM: listado incompleto');
  return ids;
}
const DAYS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
export function range(raw) {
  if (!raw) return null;
  if (fold(raw) === 'cerrado') return { status: 'closed', opens: null, closes: null, opens_2: null, closes_2: null };
  const match = /^(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})(?:\s*\/\s*(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2}))?$/.exec(raw);
  if (!match) throw new Error(`BM: horario desconocido: ${raw}`);
  const [, opens, closes, opens2, closes2] = match;
  if ([opens, closes, opens2, closes2].some((t) => t && !/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(t))
    || opens === '24:00' || opens >= closes || (opens2 && (opens2 <= closes || opens2 >= closes2))) throw new Error(`BM: tramos inválidos: ${raw}`);
  return { status: 'open', opens, closes, opens_2: opens2 ?? null, closes_2: closes2 ?? null };
}
export function detail(html, id) {
  const main = html.match(/<section id="contenido">([\s\S]*?)<\/section>/)?.[1];
  if (!main || !html.includes(`tienda-${id}.htm`)) throw new Error(`BM ${id}: identidad de ficha incorrecta`);
  const city = text(main.match(/class="titu_poblacion">([\s\S]*?)<\/span>/)?.[1]);
  const heading = main.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/)?.[1];
  const name = text(heading?.split(/<br\s*\/?>/i).slice(1).join(' '));
  const address = text(main.match(/Direcci&oacute;n:<\/span>([\s\S]*?)<br\s*\/?>/i)?.[1]);
  const summary = text(main.match(/Horario:<\/span>([\s\S]*?)<br\s*\/?>/i)?.[1]);
  const table = main.match(/<table\s+id\s*=\s*"horarios_tienda"[^>]*>([\s\S]*?)<\/table>/)?.[1];
  if (table == null) throw new Error(`BM ${id}: falta tabla de horarios`);
  const days = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((c) => text(c[1])));
  const tags = (label) => {
    const section = main.split(`>${label}</span>`)[1]?.split('</ul>')[0] ?? '';
    return [...section.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]));
  };
  const points = markers(html);
  if (points.length !== 1 || fold(text(points[0][0])) !== fold(`${city}: ${name}`)) throw new Error(`BM ${id}: marcador contradictorio`);
  return { id, name, city, address, summary, days, sections: tags('SECCIONES'), services: tags('SERVICIOS'), latitude: points[0][1], longitude: points[0][2] };
}
const TAGS = { 'servicio a domicilio': 'entrega_a_domicilio', 'area infantil': 'zona_de_juegos', perfumeria: 'perfumeria', bodega: 'bodega', fruteria: 'fruteria', carniceria: 'carniceria', charcuteria: 'charcuteria', pescaderia: 'pescaderia', cremeria: 'cremeria', panaderia: 'bake', congelados: 'congelados', parafarmacia: 'parafarmacia', saludable: 'saludable', bazar: 'bazar', textil: 'textil', helados: 'helados', cafeteria: 'cafeteria', 'platos preparados': 'platos_preparados' };
export function buildDirectory(rows, { today, syncedAt }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || addDays(today, 0) !== today) throw new Error('BM: fecha inválida');
  const stores = [], hours = [], issues = [], ids = new Set();
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  for (const row of rows) {
    const { id, name, latitude, longitude } = row;
    const address = /^(.*?)\s+(\d{5})\s+(.+?)\.?$/.exec(row.address);
    if (!/^\d+$/.test(id) || ids.has(id) || !/^BM\b/.test(name) || !address || !row.city
      || !Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < 39 || latitude > 44 || longitude < -7 || longitude > 0) throw new Error(`BM ${id}: ubicación o identidad inválida`);
    ids.add(id);
    let cp = address[2];
    // Same street's address confirmed by https://www.setaldegroup.com/es/contacto/.
    const corrected = id === '14138' && cp === '29720' && fold(row.city) === 'azkoitia' && latitude > 43 && longitude > -2.4 && longitude < -2.2;
    if (corrected) { cp = '20720'; issues.push(`${id}: CP original 29720 corregido a 20720 (Azkoitia)`); }
    if (!['01', '05', '20', '26', '28', '31', '33', '39', '48', '50'].includes(cp.slice(0, 2))) throw new Error(`BM ${id}: provincia inesperada ${cp}`);
    if (row.days.length !== 7 || row.days.some((d, i) => d.length !== 2 || fold(d[0]) !== DAYS[(weekday + i) % 7])) throw new Error(`BM ${id}: calendario no comienza hoy o no contiene siete días ordenados`);
    const tags = [...row.sections, ...row.services].map(fold);
    const unmapped = tags.filter((tag) => tag !== 'parking' && !TAGS[tag]);
    if (unmapped.length) throw new Error(`BM ${id}: secciones o servicios nuevos: ${unmapped.join(', ')}`);
    const base = { chain: CHAIN, external_id: id, source_date: today, synced_at: syncedAt };
    stores.push({ ...base, country: 'ES', address: address[1], postal_code: cp, city: title(row.city), province: PROVINCIAS[cp.slice(0, 2)], latitude, longitude,
      name, format: name.match(/^BM\s+(SHOP|URBAN|COMPLET|RAPID)\b/i)?.[1].toLowerCase() ?? 'bm', phone: null,
      has_parking: tags.includes('parking') ? true : null, has_ready_meals: tags.includes('platos preparados') ? true : null,
      services: [...new Set(tags.map((t) => TAGS[t]).filter(Boolean))], opened_on: null, status: null, status_from: null, status_to: null,
      published: true, retired_at: null, source_url: shopURL(id), store_url: shopURL(id),
      hours_text: { summary: row.summary, rolling: row.days, captured_on: today, sections: row.sections, services: row.services,
        ...(corrected && { original_postal_code: '29720', postal_code_source: 'https://www.setaldegroup.com/es/contacto/' }) } });
    // The official table rotates from today through the next six days. Never
    // repeat it as a regular week: weekday closures can be date exceptions.
    const allBlank = row.days.every((d) => !d[1]);
    for (let i = 0; i < 7; i++) {
      let value = range(row.days[i][1]);
      // Explicit weekday text is a fallback only; Sunday stays unknown.
      if (allBlank && /^LUN-SAB:\s*/i.test(row.summary) && (weekday + i) % 7 !== 0) {
        value = range(row.summary.replace(/^LUN-SAB:\s*/i, ''));
      }
      if (value) hours.push({ ...base, date: addDays(today, i), ...value, special_code: 'PUBLISHED' });
    }
    if (allBlank) issues.push(`${id}: tabla vacía; solo se usan los días explícitos del resumen`);
  }
  return { stores, hours, issues };
}
export function assertDirectory({ stores, hours }, { minStores = 340, previousCount = 0 } = {}) {
  if (stores.length < Math.max(minStores, previousCount * 0.98)) throw new Error(`BM: directorio incompleto (${stores.length})`);
  if (new Set(hours.map((h) => h.external_id)).size < stores.length * 0.9) throw new Error('BM: faltan horarios en más del 10 % de tiendas');
  if (stores.some((s) => s.chain !== CHAIN || s.phone !== null) || hours.some((h) => h.chain !== CHAIN)) throw new Error('BM: cadena o teléfonos inesperados');
}
