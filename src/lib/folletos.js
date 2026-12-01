// Folletos semanales de Aldi y Lidl (/supermercados/<súper>/folleto/). Al compilar
// se leen de sus webs oficiales las FECHAS y la DIRECCIÓN de cada folleto, y la
// página solo enlaza allí: no se descarga, copia ni muestra nada del folleto
// (ni PDF, ni páginas, ni portada). Los avisos legales de ambas cadenas prohíben
// reproducir sus contenidos con fines comerciales.
//
// La web se recompila los lunes (cron `web-rebuild-weekly-flyers`) y tras cada
// sync de catálogo. Si una cadena no responde o cambia su página, la nuestra
// sale igual, con el enlace general y sin fechas (nunca rompe la compilación).

const ALDI_BASE = 'https://www.aldi.es';
const LIDL_INDEX = 'https://www.lidl.es/c/descubre-nuevas-ofertas-cada-semana-folletos-lidl/s10087402';
const LIDL_API = 'https://endpoints.leaflets.schwarz/v4/flyer';

/** Cadenas con página de folleto. `url`: la dirección oficial que no cambia. */
export const FLYER_STORES = {
  lidl: { url: LIDL_INDEX },
  aldi: { url: `${ALDI_BASE}/folleto.html` },
};

export const flyerPagePath = (store, lang = 'es') => {
  if (!FLYER_STORES[store]) return null;
  return lang === 'ca' ? `/ca/supermercats/${store}/fullet/` : `/supermercados/${store}/folleto/`;
};

const MONTHS_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DAY = 86_400_000;

const iso = (y, m, d) => {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : null;
};

/** Fecha de hoy en España (la compilación corre en UTC). */
export const todayInSpain = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(now);

/** Lunes de la semana ISO `week` de `year`, en milisegundos. */
function isoMonday(year, week) {
  const jan4 = Date.UTC(year, 0, 4);
  const weekday = (new Date(jan4).getUTCDay() + 6) % 7;
  return jan4 - weekday * DAY + (week - 1) * 7 * DAY;
}

/**
 * «… ofertas del 30 de noviembre al 6 de diciembre» (o «del 7 al 13 de
 * diciembre») de la semana `week`/`year` → { from, to } en ISO, o null.
 * El año no viene en el texto: se toma el que deja `from` junto a esa semana.
 */
export function parseAldiRange(text, year, week) {
  const m = text.match(/del\s+(\d{1,2})(?:\s+de\s+(\p{L}+))?\s+al\s+(\d{1,2})\s+de\s+(\p{L}+)/iu);
  if (!m) return null;
  const toMonth = MONTHS_ES.indexOf(m[4].toLowerCase()) + 1;
  const fromMonth = m[2] ? MONTHS_ES.indexOf(m[2].toLowerCase()) + 1 : toMonth;
  if (!toMonth || !fromMonth) return null;
  const monday = isoMonday(year, week);
  const from = [year - 1, year, year + 1]
    .map((y) => iso(y, fromMonth, Number(m[1])))
    .filter(Boolean)
    .sort((a, b) => Math.abs(Date.parse(a) - monday) - Math.abs(Date.parse(b) - monday))[0];
  // Si la fecha no cae en esa semana (±4 días), la página ha cambiado de formato.
  if (!from || Math.abs(Date.parse(from) - monday) > 4 * DAY) return null;
  const fromYear = Number(from.slice(0, 4));
  const to = iso(fromMonth > toMonth ? fromYear + 1 : fromYear, toMonth, Number(m[3]));
  return to && to >= from ? { from, to } : null;
}

/** Enlaces a los folletos semanales de /folleto.html de Aldi (Península). */
export function parseAldiIndex(html) {
  const found = new Map();
  for (const [, path, week, year] of html.matchAll(/href="(?:https:\/\/www\.aldi\.es)?(\/folleto\/semanal-(\d{1,2})-(\d{4})\.html)[^"]*"/g)) {
    found.set(path, { url: `${ALDI_BASE}${path}`, week: Number(week), year: Number(year) });
  }
  return [...found.values()];
}

/** Título del visor de Lidl («30/11/26-6/12/26») → { from, to } o null. */
export function parseLidlRange(title) {
  const m = String(title ?? '').match(/(\d{1,2})\/(\d{1,2})\/(\d{2})\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{2})/);
  if (!m) return null;
  const [d1, m1, y1, d2, m2, y2] = m.slice(1).map(Number);
  const from = iso(2000 + y1, m1, d1);
  const to = iso(2000 + y2, m2, d2);
  return from && to && to >= from ? { from, to } : null;
}

/** Folletos enlazados en la página de folletos de Lidl: slug y dirección. */
export function parseLidlIndex(html) {
  const found = new Map();
  for (const [, slug] of html.matchAll(/href="https:\/\/www\.lidl\.es\/l\/folletos\/([a-z0-9-]+)\/ar\/\d+"/g)) {
    found.set(slug, { slug, url: `https://www.lidl.es/l/folletos/${slug}/ar/0` });
  }
  return [...found.values()];
}

/** Nombre corto de un folleto de Lidl por su dirección. */
const lidlKind = (slug) => (/aliment/.test(slug) ? 'food' : /bazar/.test(slug) ? 'bazaar' : 'other');

/** Fuera los caducados; primero el vigente y, entre los de igual fecha, alimentación. */
export function selectFlyers(flyers, today = todayInSpain()) {
  const order = { food: 0, weekly: 0, bazaar: 1, other: 2 };
  return flyers
    .filter((f) => f.to >= today)
    .sort((a, b) => a.from.localeCompare(b.from) || order[a.kind] - order[b.kind])
    .map((f) => ({ ...f, current: f.from <= today }));
}

async function fetchText(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'QueFalta-web-build' } });
    if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

/** Un folleto ilegible no se lleva por delante a los demás. */
async function readEach(items, read) {
  const results = await Promise.allSettled(items.map(read));
  for (const r of results) if (r.status === 'rejected') console.warn(`[folletos] ${r.reason.message}`);
  return results.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));
}

const READERS = {
  async aldi() {
    const index = parseAldiIndex(await fetchText(FLYER_STORES.aldi.url));
    return readEach(index, async ({ url, week, year }) => {
      const html = await fetchText(url);
      const range = parseAldiRange(html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? '', year, week)
        // La página no siempre trae <title>: el mismo texto está en sus metadatos.
        ?? parseAldiRange(html.match(/Folleto semanal[^"<]*?del\s+\d[^"<]*/i)?.[0] ?? '', year, week);
      return range && { url, kind: 'weekly', ...range };
    });
  },
  async lidl() {
    const index = parseLidlIndex(await fetchText(FLYER_STORES.lidl.url));
    return readEach(index, async ({ slug, url }) => {
      const data = JSON.parse(await fetchText(`${LIDL_API}?flyer_identifier=${slug}&region_id=0&region_code=0`));
      // Las fechas del título son las que ve el cliente; offerEndDate del mismo
      // folleto puede ir una semana más allá. Sin fechas en el título (revistas,
      // juguetes) no es un folleto semanal.
      const range = parseLidlRange(data.flyer?.title);
      return range && { url, kind: lidlKind(slug), ...range };
    });
  },
};

const cache = new Map();

/** Folletos no caducados de una cadena (una lectura por compilación). */
export function loadFlyers(store) {
  if (!cache.has(store)) {
    cache.set(store, READERS[store]().then(selectFlyers).then((flyers) => {
      if (!flyers.length) console.warn(`[folletos] ${store}: ningún folleto vigente con fechas`);
      return flyers;
    }).catch((error) => {
      console.warn(`[folletos] No se pudo leer ${store}: ${error.message}`);
      return [];
    }));
  }
  return cache.get(store);
}

/** Fechas en corto: «30 nov–6 dic» o «7–13 dic». */
export function shortRange({ from, to }, lang = 'es') {
  const locale = lang === 'ca' ? 'ca-ES' : 'es-ES';
  const date = (s) => new Date(`${s}T12:00:00Z`);
  const mon = (s) => date(s).toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' }).replace(/^(de |d['’])/, '').replace('.', '');
  const day = (s) => date(s).getUTCDate();
  return from.slice(0, 7) === to.slice(0, 7)
    ? `${day(from)}–${day(to)} ${mon(to)}`
    : `${day(from)} ${mon(from)}–${day(to)} ${mon(to)}`;
}

/** Fechas en largo: «del 30 de noviembre al 6 de diciembre» (ca: «de l'1 al 7 de desembre»). */
export function longRange({ from, to }, lang = 'es') {
  const locale = lang === 'ca' ? 'ca-ES' : 'es-ES';
  const date = (s) => new Date(`${s}T12:00:00Z`);
  const full = (s) => date(s).toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const start = from.slice(0, 7) === to.slice(0, 7) ? String(date(from).getUTCDate()) : full(from);
  if (lang !== 'ca') return `del ${start} al ${full(to)}`;
  // En catalán, ante 1 y 11 el artículo se apostrofa.
  const elided = (s) => [1, 11].includes(date(s).getUTCDate());
  return `${elided(from) ? "de l'" : 'del '}${start} ${elided(to) ? "a l'" : 'al '}${full(to)}`;
}
