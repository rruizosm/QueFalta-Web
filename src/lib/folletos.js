// Folletos de las cadenas (/supermercados/<súper>/folleto/ y el índice
// /supermercados/folletos/). Al compilar se leen de sus webs oficiales las FECHAS
// y la DIRECCIÓN de cada página del folleto; el visor (VisorFolleto.astro) las
// pinta en el navegador DESDE EL SERVIDOR DE LA CADENA. Aquí no se descarga ni se
// aloja nada: ni PDF, ni imágenes, ni texto.
//
// Para retirar el visor de una cadena (p. ej. si lo pide), basta `viewer: false`:
// su página se queda con las fechas y el enlace a la web oficial.
//
// Si una cadena no responde o cambia su página, la nuestra sale igual, con el
// enlace general y sin folletos (nunca rompe la compilación).
import { operaEnZonaCatalana } from '../data/comparadorZonas.js';
import { FOLLETO_URL, loadFolleto } from './folleto.js';
import { catalogSlug } from './rutas.js';

const ALDI_BASE = 'https://www.aldi.es';
const LIDL_INDEX = 'https://www.lidl.es/c/descubre-nuevas-ofertas-cada-semana-folletos-lidl/s10087402';
const LIDL_API = 'https://endpoints.leaflets.schwarz/v4/flyer';
const HIPERDINO_VIEWER = 'https://folletos.hiperdino.es';
const PUBLITAS_IMAGES = 'https://view.publitas.com';
// API de Publitas de Alcampo, la que usa su propio visor de folletos: la clave es
// la pública de ese visor (folletos.bckts.are.external.alcampo.es/js/config.js).
const ALCAMPO_API = 'https://api.ari.auchan.com/esp/publitas/v2/groups/21552/publications?state=public';
const ALCAMPO_KEY = '3d34e108-0b6e-4497-b171-8beafda7a51f';
const CONSUM_INDEX = 'https://www.consum.es/supermercados/';
const GADIS_BASE = 'https://www.gadis.es';
const EROSKI_INDEX = 'https://www.eroski.es/ofertas/catalogos-y-folletos/';
const AHORRAMAS_VIEWER = 'https://folletos.ahorramas.com/actual/';
// La dirección lleva el año: la de 2027 hay que cambiarla a mano.
const SORLI_VIEWER = 'https://viewer.ipaper.io/sorli/fulletons2026/';
const ELJAMON_VIEWER = 'https://portal.supermercadoseljamon.com/Folleto/';
const HIPERBER_PAGE = 'https://hiperber.com/ofertas-del-mes/';
const PLUSFRESC_INDEX = 'https://www.plusfresc.cat/ofertes/';
const FROIZ_INDEX = 'https://froiz.es/folleto/';

/**
 * Cadenas con página de folleto (clave del comparador: Bonpreu i Esclat es
 * «esclat»). `url`: la dirección oficial que no cambia.
 */
export const FLYER_STORES = {
  lidl: { url: LIDL_INDEX, viewer: true },
  // Aldi firma las imágenes de sus páginas con un permiso que caduca: se
  // incrusta su visor oficial en vez de pintar las páginas.
  aldi: { url: `${ALDI_BASE}/folleto.html`, viewer: true },
  esclat: { url: FOLLETO_URL, viewer: true },
  hiperdino: { url: 'https://www.hiperdino.es/c9504/folletos/', viewer: true },
  gadis: { url: `${GADIS_BASE}/folletos`, viewer: true },
  // Eroski y Sorli usan el mismo visor que Aldi: también se incrusta.
  eroski: { url: EROSKI_INDEX, viewer: true },
  ahorramas: { url: 'https://www.ahorramas.com/folletos.html', viewer: true },
  sorli: { url: 'https://www.sorliclic.com/ca/folleto-digital', viewer: true },
  // Su robots.txt pide que los programas no lean el folleto: no se lee nada al
  // compilar; su portada, que siempre enlaza al vigente, se incrusta tal cual.
  condis: { url: 'https://folleto.condis.es/', viewer: true },
  // Su visor (turn.js) carga las páginas sueltas: se pintan en el nuestro.
  eljamon: { url: 'https://www.supermercadoseljamon.com/folleto', viewer: true },
  // El folleto es un PDF de Google Drive: se incrusta su vista previa.
  hiperber: { url: HIPERBER_PAGE, viewer: true },
  // Plusfresc y Froiz solo publican PDF, que en el móvil no se ve dentro de una
  // página (y el de Plusfresc no se deja leer desde otra web; su ficha, incrustada,
  // sale en blanco según el ancho): la tarjeta abre el PDF en una pestaña.
  plusfresc: { url: PLUSFRESC_INDEX, viewer: true },
  froiz: { url: FROIZ_INDEX, viewer: true },
  // Folletos en Publitas: portada, fechas y páginas en nuestro visor.
  alcampo: { url: 'https://www.compraonline.alcampo.es/content/folletos-alcampo', viewer: true },
  // Consum: visor no incrustable; la tarjeta abre el folleto en otra pestaña.
  consum: { url: CONSUM_INDEX, viewer: true },
};

/** Zonas de los folletos de Eroski (no publica uno nacional), en orden. */
export const FLYER_ZONES = {
  pv: { es: 'País Vasco y Navarra', ca: 'País Basc i Navarra' },
  esp: { es: 'Resto de la Península', ca: 'Resta de la Península' },
  ga: { es: 'Galicia y Asturias', ca: 'Galícia i Astúries' },
  ib: { es: 'Baleares', ca: 'Balears' },
};

/** Folletos que se enseñan en cada idioma: en catalán, solo los de su zona. */
export const flyersIn = (flyers, lang = 'es') => (lang === 'ca' ? flyers.filter((f) => !f.zone || f.zone === 'ib') : flyers);

/** Página del folleto de una cadena; null si no tiene (o no tiene en ese idioma). */
export const flyerPagePath = (store, lang = 'es') => {
  if (!FLYER_STORES[store]) return null;
  if (lang === 'ca') return operaEnZonaCatalana(store) ? `/ca/supermercats/${catalogSlug(store)}/fullet/` : null;
  return `/supermercados/${catalogSlug(store)}/folleto/`;
};

/** Índice con los folletos de todas las cadenas. */
export const flyersIndexPath = (lang = 'es') => (lang === 'ca' ? '/ca/supermercats/fullets/' : '/supermercados/folletos/');

const MONTHS_CA = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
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
  if (!from || !to || to < from) return null;
  // A veces el título trae una errata en el año («14/12/16-20/12/26»): un folleto
  // semanal no dura meses. Sin rango, mandan las fechas de la API.
  return Date.parse(to) - Date.parse(from) <= 45 * DAY ? { from, to } : null;
}

/** «Del 4 al 17 de diciembre de 2026» → { from, to } o null. */
export function parseSpanishRange(text) {
  const m = String(text ?? '').match(/del\s+(\d{1,2})(?:\s+de\s+(\p{L}+))?(?:\s+de\s+\d{4})?\s+al\s+(\d{1,2})\s+de\s+(\p{L}+)\s+(?:de\s+)?(\d{4})/iu);
  if (!m) return null;
  const toMonth = MONTHS_ES.indexOf(m[4].toLowerCase()) + 1;
  const fromMonth = m[2] ? MONTHS_ES.indexOf(m[2].toLowerCase()) + 1 : toMonth;
  if (!toMonth || !fromMonth) return null;
  const year = Number(m[5]);
  const from = iso(fromMonth > toMonth ? year - 1 : year, fromMonth, Number(m[1]));
  const to = iso(year, toMonth, Number(m[3]));
  return from && to && to >= from ? { from, to } : null;
}

/** «Del 9 de desembre de 2026 al 5 de gener de 2027» o «de l'1 al 14 d'abril de 2026» → { from, to } o null. */
export function parseCatalanRange(text) {
  const plain = String(text ?? '').replace(/&#(?:39|x27|8217|x2019);|’/gi, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
  const m = plain.match(/de(?:l\s+|\s+l')(\d{1,2})(?:\s+(?:de\s+|d')(\p{L}+)(?:\s+(?:de\s+|del\s+)(\d{4}))?)?\s+a(?:l\s+|\s+l')(\d{1,2})\s+(?:de\s+|d')(\p{L}+)\s+(?:de\s+|del\s+)(\d{4})/iu);
  if (!m) return null;
  const toMonth = MONTHS_CA.indexOf(m[5].toLowerCase()) + 1;
  const fromMonth = m[2] ? MONTHS_CA.indexOf(m[2].toLowerCase()) + 1 : toMonth;
  if (!toMonth || !fromMonth) return null;
  const year = Number(m[6]);
  const from = iso(m[3] ? Number(m[3]) : fromMonth > toMonth ? year - 1 : year, fromMonth, Number(m[1]));
  const to = iso(year, toMonth, Number(m[4]));
  return from && to && to >= from ? { from, to } : null;
}

const EROSKI_FORMATS = ['hiper', 'center', 'city', 'familia'];
/** Zona y formato de tienda de un folleto de Eroski, por su dirección. */
function eroskiPlace(path) {
  const m = path.match(/^eroski\/(?:super|hiper)mercados\/(hiper|center|city)\/(eus|esp)\//)
    ?? path.match(/^vegalsa\/(?:supermercados|hipermercados|familia)\/(hiper|center|city|familia)\/(todas|galicia)\//)
    ?? path.match(/^baleares\d*\/(hiper|center|city)-(mercat)\//);
  return m && { format: m[1], zone: { eus: 'pv', esp: 'esp', mercat: 'ib' }[m[2]] ?? 'ga' };
}

/**
 * Tarjetas de la página de folletos de Eroski: los quincenales de cada zona y
 * formato (sin Aliprox ni Rapid, que son franquicias pequeñas) y los especiales
 * de la Península. El listado solo da la fecha de fin: `from` es null salvo que ya
 * esté publicado también el siguiente, que empieza al acabar el vigente.
 */
export function parseEroskiIndex(html) {
  const weekly = new Map();
  const special = new Map();
  for (const [, path, name, to] of html.matchAll(/data-url="https:\/\/folletos\.eroski\.es\/([^"]+)"\s+data-name="([^"]*)"(?:(?!data-url=)[\s\S])*?hasta:\s*(\d{4}-\d{2}-\d{2})/g)) {
    const url = `https://folletos.eroski.es/${path}`;
    const place = eroskiPlace(path);
    if (place) weekly.set(url, { url, ...place, kind: 'weekly', from: null, to });
    else if (/^eroski\/monografico-[^/]+\/esp\//.test(path)) {
      special.set(url, { url, zone: 'esp', kind: 'special', label: sentence(name.replace(/^Especial\s+EROSKI\s+/i, '')), from: null, to });
    }
  }
  const zones = Object.keys(FLYER_ZONES);
  const list = [...weekly.values()].sort((a, b) => zones.indexOf(a.zone) - zones.indexOf(b.zone)
    || EROSKI_FORMATS.indexOf(a.format) - EROSKI_FORMATS.indexOf(b.format) || a.to.localeCompare(b.to));
  list.forEach((f, i) => {
    const prev = list[i - 1];
    if (prev?.zone === f.zone && prev.format === f.format && prev.to < f.to) f.from = new Date(Date.parse(prev.to) + DAY).toISOString().slice(0, 10);
  });
  return [...list, ...special.values()];
}

/**
 * Fechas que lleva escritas la portada de un folleto de Eroski («Del 26/11 al
 * 16/12»), o null. La portada trae también las de algunas secciones: vale la que
 * acaba cuando dice el listado (`to`), que a veces se va un día.
 */
export function parseEroskiRange(text, to) {
  const year = Number(to.slice(0, 4));
  const near = (r) => r && Math.abs(Date.parse(r.to) - Date.parse(to)) <= 2 * DAY;
  for (const [, d1, m1, d2, m2] of text.matchAll(/(\d{1,2})\/(\d{1,2}) al (\d{1,2})\/(\d{1,2})(?![\d/])/g)) {
    const range = { from: iso(Number(m1) > Number(m2) ? year - 1 : year, Number(m1), Number(d1)), to: iso(year, Number(m2), Number(d2)) };
    if (range.from && range.to && near(range)) return range;
  }
  const range = parseSpanishRange(text);
  return near(range) ? range : null;
}

/** «Del 03/12/2026 al 16/12/2026» o «DEL 03-12 AL 16-12-2026» → { from, to } o null. */
export function parseNumericRange(text) {
  const m = String(text ?? '').match(/del\s+(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\s+al\s+(\d{1,2})[/-](\d{1,2})[/-](\d{4})/i);
  if (!m) return null;
  const [d1, m1, y1, d2, m2, y2] = m.slice(1).map((x) => (x ? Number(x) : null));
  const from = iso(y1 ?? (m1 > m2 ? y2 - 1 : y2), m1, d1);
  const to = iso(y2, m2, d2);
  return from && to && to >= from ? { from, to } : null;
}

/** Vista previa de Google Drive del folleto de Hiperber (en una ventana de su página), o null. */
export const parseHiperberDrive = (html) => html.match(/https:\/\/drive\.google\.com\/file\/d\/([\w-]{20,})\/preview/)?.[1] ?? null;

/** Fichas de la página de ofertas de Plusfresc: dirección y título. */
export function parsePlusfrescIndex(html) {
  const found = new Map();
  for (const [, url, title] of html.matchAll(/href="(https:\/\/www\.plusfresc\.cat\/oferta\/[a-z0-9-]+\/)"\s+title="([^"]*)"/g)) found.set(url, { url, title });
  return [...found.values()];
}

/**
 * Folletos de la página de Froiz: título, fechas (las que tengan), PDF y la
 * portada de su visor. Sin fechas legibles queda `to` en null.
 */
export function parseFroizIndex(html) {
  const decode = (t) => t.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  // Portadas: las del visor de cada PDF, que va en otra parte de la página.
  const covers = new Map();
  for (const [, raw] of html.matchAll(/data-flipbook-options="([^"]+)"/g)) {
    try {
      const { pdfUrl, lightboxThumbnailUrl } = JSON.parse(decode(raw));
      if (pdfUrl && lightboxThumbnailUrl) covers.set(pdfUrl, lightboxThumbnailUrl.replace(/\?\d+$/, ''));
    } catch { /* un visor ilegible no quita el folleto */ }
  }
  const start = html.indexOf('Nuestros Folletos');
  const end = html.indexOf('Newsletter', start);
  if (start < 0) return [];
  const section = html.slice(start, end > start ? end : undefined);
  const found = new Map();
  let last = 0;
  // Cada tarjeta: título, fechas, «Ver online» y el enlace «Descargar» al PDF.
  for (const m of section.matchAll(/href="(https:\/\/froiz\.es\/wp-content\/uploads\/[^"]+\.pdf)"/g)) {
    const lines = section.slice(last, m.index).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '\n').split('\n')
      .map((l) => l.trim()).filter((l) => l && !l.startsWith('<') && !/^(Ver online|Descargar|Compartir|Nuestros Folletos)$/i.test(l));
    last = m.index + m[0].length;
    const [title, dates] = lines.slice(-2);
    if (!title || !dates || found.has(m[1])) continue;
    const range = parseSpanishRange(dates);
    const until = !range && dates.match(/hasta el (\d{1,2}) de (\p{L}+) de (\d{4})/iu);
    const to = range?.to ?? (until ? iso(Number(until[3]), MONTHS_ES.indexOf(until[2].toLowerCase()) + 1, Number(until[1])) : null);
    found.set(m[1], { url: m[1], title, from: range?.from ?? null, to, cover: covers.get(m[1]) ?? null });
  }
  return [...found.values()];
}

/**
 * Folleto de Consum enlazado en su página de supermercados: la edición en
 * castellano (CS-xxxx.E.0.0) más reciente; la fecha de la carpeta es la de inicio.
 */
export function parseConsumIndex(html) {
  const found = [...html.matchAll(/https:\/\/www\.consum\.es\/content\/docs\/(\d{4})(\d{2})(\d{2})\/folleto\/(CS-\d+\.E\.0\.0)\/index\.html/g)]
    .map(([url, y, m, d, edition]) => ({ url, edition, from: iso(Number(y), Number(m), Number(d)) }))
    .filter((f) => f.from)
    .sort((a, b) => b.from.localeCompare(a.from) || a.edition.localeCompare(b.edition));
  return found[0] ?? null;
}

/** Páginas del folleto de Ahorramás, según el control.json de su visor. */
export function parseAhorramasPages({ a: edition, c }) {
  const { w, h, p } = c ?? {}; // w y h: las de la doble página
  if (!p?.np) return [];
  // La dirección es siempre la misma y cambia de contenido con cada folleto: la
  // edición detrás evita mezclar páginas viejas guardadas por el navegador.
  const at = (dir, n) => `${AHORRAMAS_VIEWER}${dir}${n}.jpg?v=${encodeURIComponent(edition ?? '')}`;
  return Array.from({ length: p.np }, (_, i) => ({ src: at(p.n, i + 1), hd: at(p.z, i + 1), thumb: at(p.t, i + 1), w: w / 2 || 710, h: h || 1004 }));
}

/** Visores enlazados en la página de folletos de HiperDino. */
export function parseHiperdinoIndex(html) {
  return [...new Set([...html.matchAll(/https:\/\/folletos\.hiperdino\.es\/([a-z0-9-]+)\/\?publitas_embed/g)].map((m) => m[1]))];
}

/** Tarjetas de la página de folletos de Gadis: dirección, nombre y fechas. */
export function parseGadisIndex(html) {
  const found = new Map();
  for (const [, path, name, d1, m1, d2, m2, y] of html.matchAll(/href="(\/folleto-online\/[^"]+)"><img alt="Imagen Folleto ([^"]*)"(?:(?!\/folleto-online\/)[\s\S])*?<strong>(\d{1,2})\/(\d{1,2}) al (\d{1,2})\/(\d{1,2}), (\d{4})/g)) {
    const year = Number(y);
    const from = iso(Number(m1) > Number(m2) ? year - 1 : year, Number(m1), Number(d1));
    const to = iso(year, Number(m2), Number(d2));
    if (from && to && to >= from) found.set(path, { url: `${GADIS_BASE}${path}`, name, from, to });
  }
  return [...found.values()];
}

/** Imágenes de las páginas de un folleto de Gadis, en orden. */
export function parseGadisPages(html) {
  const urls = [...html.matchAll(/https:\/\/assets\.gadisa\.es\/uploads\/booklet\/[^"\\]+?-\d{4}\.webp/g)].map((m) => encodeURI(decodeURI(m[0])));
  const page = (u) => Number(u.match(/-(\d{4})\.webp$/)[1]);
  return [...new Set(urls)].sort((a, b) => page(a) - page(b));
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

/** Fuera los caducados; primero los de cada semana (vigente y alimentación antes) y al final los especiales. */
export function selectFlyers(flyers, today = todayInSpain()) {
  const order = { food: 0, weekly: 0, bazaar: 1, other: 2, special: 3 };
  const special = (f) => Number(f.kind === 'special');
  return flyers
    .filter((f) => !f.to || f.to >= today)
    .sort((x, y) => special(x) - special(y) || (x.from ?? '').localeCompare(y.from ?? '') || order[x.kind] - order[y.kind])
    .map((f) => ({ ...f, current: !f.from || f.from <= today }));
}

/** Identificador de cada folleto en la dirección del visor (#ver=<id>), sin repetir. */
export function withIds(flyers) {
  const used = new Set();
  const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return flyers.map((f) => {
    const label = typeof f.label === 'object' ? f.label?.es : f.label;
    const base = label && (f.kind === 'special' || !f.format) ? slug(label)
      : f.format ? `${f.format}-${f.zone}${f.from ? `-${f.from}` : ''}` : `${f.kind}-${f.from ?? 'actual'}`;
    let id = base;
    for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
    used.add(id);
    return { ...f, id };
  });
}

/** «REVISTA NAVIDAD» → «Revista Navidad»: solo la primera en mayúscula, y los nombres propios. */
const sentence = (text) => {
  const low = text.trim().toLocaleLowerCase('es');
  return (low.charAt(0).toLocaleUpperCase('es') + low.slice(1)).replace(/\bnavidad\b/g, 'Navidad').replace(/\bnadal\b/g, 'Nadal');
};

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

/** Del visor de una cadena (iPaper): la portada que da para compartir el folleto y el texto de su primera página. */
const readViewer = (html) => ({
  cover: meta(html, 'og:image'),
  text: html.match(/"pageTexts":\["((?:[^"\\]|\\.)*)"/)?.[1] ?? '',
});
const fetchViewer = (url) => fetchText(url).then(readViewer, () => ({ cover: null, text: '' }));

const meta = (html, property) => html.match(new RegExp(`(?:property|name)="${property}"\\s+content="([^"]*)"`, 'i'))?.[1] ?? null;

/** Páginas de un folleto de Publitas (HiperDino, Alcampo), de su spreads.json. */
async function publitasPages(url) {
  const spreads = JSON.parse(await fetchText(`${url}spreads.json`));
  return spreads.flatMap((s) => s.pages).flatMap((p) => {
    if (!p.images?.at1200) return [];
    const [h, w] = [/height=(\d+)/, /width=(\d+)/].map((re) => Number(p.screenshots?.at1200?.match(re)?.[1]) || 0);
    const at = (size) => (p.images[size] ? `${PUBLITAS_IMAGES}${p.images[size]}` : undefined);
    return [{ src: at('at1200'), hd: at('at2400'), thumb: at('at200'), w: w || 1001, h: h || 1437 }];
  });
}

/**
 * Folletos de Alcampo en Publitas que se enseñan: los programados (con fechas) y
 * asignados a tiendas, de la edición nacional. Fuera las de Canarias, Madrid,
 * catalán y las de cada formato pequeño; de cada nombre, la que llega a más tiendas.
 */
export function selectAlcampo(publications) {
  const regional = /canarias|catal|_cat\b|madrid|unico|únic|_hp\b|_hp[_|]|_sst|superstore|supermercado|apertura/i;
  const best = new Map();
  for (const p of publications) {
    if (p.state !== 'online' || !p.metatag_ids?.length || !p.schedule_online_at || !p.schedule_offline_at || regional.test(p.title)) continue;
    // El nombre corto va antes de la barra («GOURMET_HG_NACIONAL | Gourmet»).
    const code = p.title.split('|')[0].trim();
    const name = code.replace(/_/g, ' ').replace(/\b(hg|nacional|alcampo|digital)\b/gi, '').replace(/\b\d+\b/g, '').replace(/\s+/g, ' ').trim();
    const key = name.toLowerCase();
    if (!best.has(key) || best.get(key).metatag_ids.length < p.metatag_ids.length) best.set(key, { ...p, name, code });
  }
  return [...best.values()].map((p) => ({
    url: p.public_url,
    weekly: /tr[aá]fico/i.test(p.code),
    label: sentence(p.name.normalize('NFC').replace(/^cat[aá]logo\s+/i, '')).replace(/\bchicote\b/, 'Chicote'),
    from: todayInSpain(new Date(p.schedule_online_at)),
    // Se retira a las 00:00 del día de `offline`: el último día es el anterior.
    to: todayInSpain(new Date(Date.parse(p.schedule_offline_at) - 1000)),
    cover: p.cover_url?.replace(/size=at\d+/, 'size=at600') ?? null,
  }));
}

// Cada lector devuelve folletos { url, kind, label?, from, to, cover, pages } o,
// si la cadena no da las páginas sueltas, { …, embed } con su visor oficial. Sin
// fechas legibles, `from` o `to` van a null; zone y format, solo Eroski.
// pages: [{ src, hd?, thumb?, w, h }] (w y h solo dan la proporción).
const READERS = {
  async aldi() {
    const index = parseAldiIndex(await fetchText(FLYER_STORES.aldi.url));
    return readEach(index, async ({ url, week, year }) => {
      const html = await fetchText(url);
      const range = parseAldiRange(html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? '', year, week)
        // La página no siempre trae <title>: el mismo texto está en sus metadatos.
        ?? parseAldiRange(html.match(/Folleto semanal[^"<]*?del\s+\d[^"<]*/i)?.[0] ?? '', year, week);
      if (!range) return null;
      const embed = html.match(/https:\/\/folleto\.aldi\.es\/semanal\/[a-z0-9-]+\//)?.[0] ?? null;
      const cover = embed ? (await fetchViewer(embed)).cover : null;
      return { url, kind: 'weekly', ...range, embed, cover, pages: [] };
    });
  },
  async lidl() {
    const index = parseLidlIndex(await fetchText(FLYER_STORES.lidl.url));
    return readEach(index, async ({ slug, url }) => {
      const { flyer } = JSON.parse(await fetchText(`${LIDL_API}?flyer_identifier=${slug}&region_id=0&region_code=0`));
      if (!flyer) return null;
      // Las fechas del título son las que ve el cliente; offerEndDate del mismo
      // folleto puede ir una semana más allá.
      const range = parseLidlRange(flyer.title)
        ?? (flyer.offerStartDate && flyer.offerEndDate ? { from: flyer.offerStartDate, to: flyer.offerEndDate } : null);
      if (!range) return null;
      // Sin fechas semanales (revistas, juguetes) es un catálogo especial.
      const kind = lidlKind(slug);
      const special = kind === 'other' && !parseLidlRange(flyer.title);
      return {
        url,
        kind: special ? 'special' : kind,
        ...(special ? { label: sentence(/juguet/i.test(flyer.title) ? flyer.title : flyer.name) } : {}),
        ...range,
        cover: flyer.pages?.[0]?.thumbnail ?? null,
        pages: (flyer.pages ?? []).map((p) => ({ src: p.image, hd: p.zoom, thumb: p.thumbnail, w: p.width, h: p.height })),
      };
    });
  },
  async esclat() {
    const { url, validity, images, pages } = await loadFolleto();
    if (!validity || !images || !pages) return [];
    const page = (n, file) => `${images}/${n}/${file}.jpg`;
    return [{
      url,
      kind: 'weekly',
      ...validity,
      cover: page(1, 'page'),
      pages: Array.from({ length: pages }, (_, i) => ({ src: page(i + 1, 'page'), thumb: page(i + 1, 'thumb'), w: 720, h: 1026 })),
    }];
  },
  async hiperdino() {
    const index = parseHiperdinoIndex(await fetchText(FLYER_STORES.hiperdino.url));
    return readEach(index, async (slug) => {
      const url = `${HIPERDINO_VIEWER}/${slug}/`;
      const range = parseSpanishRange(meta(await fetchText(url), 'og:description'));
      if (!range) return null; // sin fechas (lotes y cestas): no se sabe si sigue vigente
      const pages = await publitasPages(url);
      const special = !/^ofertas/.test(slug);
      const label = special ? sentence(slug.replace(/-desde-el-.*$/, '').replace(/^folleto-/, '').replace(/-/g, ' ')) : null;
      return { url, kind: special ? 'special' : 'weekly', ...(label ? { label } : {}), ...range, cover: pages[0]?.src.replace('-at1200', '-at600') ?? null, pages };
    });
  },
  async gadis() {
    const index = parseGadisIndex(await fetchText(FLYER_STORES.gadis.url));
    return readEach(index, async ({ url, name, from, to }) => {
      const pages = parseGadisPages(await fetchText(url)).map((src) => ({ src, w: 1134, h: 1683 }));
      const special = /especial/i.test(name);
      const label = special ? sentence(name.replace(/^Gadis\s+Galicia\s+/i, '')) : null;
      return { url, kind: special ? 'special' : 'weekly', ...(label ? { label } : {}), from, to, cover: pages[0]?.src ?? null, pages };
    });
  },
  async eroski() {
    // Entre estas tres provincias salen los folletos de todas las zonas.
    const html = await readEach(['navarra', 'a-coruna', 'baleares'], (p) => fetchText(`${EROSKI_INDEX}${p}/`));
    const flyers = await readEach(parseEroskiIndex(html.join('\n')), async (f) => {
      const { cover, text } = await fetchViewer(f.url);
      return { ...f, embed: f.url, cover, pages: [], range: parseEroskiRange(text, f.to) };
    });
    // Alguna portada no lleva el texto: los de su zona que acaban igual van a la vez.
    return flyers.map(({ range, ...f }) => ({
      ...f,
      ...(range ?? (f.kind === 'weekly' ? flyers.find((g) => g.range && g.kind === 'weekly' && g.zone === f.zone && g.to === f.to)?.range : null)),
    }));
  },
  async ahorramas() {
    // Las fechas solo están dibujadas en la portada: se enseña como «vigente» sin
    // ellas. Si llevan mucho sin cambiarlo, mejor no enseñarlo.
    const cover = `${AHORRAMAS_VIEWER}datos/hires/1.jpg`;
    const modified = Date.parse((await fetch(cover, { method: 'HEAD', signal: AbortSignal.timeout(15000) })).headers.get('last-modified') ?? '');
    if (!(Date.now() - modified < 30 * DAY)) return [];
    const pages = parseAhorramasPages(JSON.parse(await fetchText(`${AHORRAMAS_VIEWER}control.json`)));
    if (!pages.length) return [];
    return [{ url: FLYER_STORES.ahorramas.url, kind: 'weekly', from: null, to: null, cover: pages[0].src, pages }];
  },
  async eljamon() {
    const [viewer, header] = await Promise.all([fetchText(ELJAMON_VIEWER), fetchText(`${ELJAMON_VIEWER}Cabecera.html`)]);
    const range = parseSpanishRange(header.replace(/<[^>]+>/g, ' '));
    const count = Number(viewer.match(/pages:\s*(\d+)/)?.[1]);
    if (!range || !count) return [];
    // Las páginas tienen siempre la misma dirección: la fecha detrás evita
    // mezclar las de un folleto anterior guardadas por el navegador.
    const at = (n) => `${ELJAMON_VIEWER}pages/${n}.jpg?v=${range.from}`;
    const pages = Array.from({ length: count }, (_, i) => ({ src: at(i + 1), w: 1653, h: 2339 }));
    return [{ url: FLYER_STORES.eljamon.url, kind: 'weekly', ...range, cover: pages[0].src, pages }];
  },
  async hiperber() {
    const id = parseHiperberDrive(await fetchText(HIPERBER_PAGE));
    if (!id) return [];
    // Las fechas van en el nombre del archivo («… DEL 03-12 AL 16-12-2026 …»).
    const title = (await fetchText(`https://drive.google.com/file/d/${id}/view`)).match(/<title>([^<]*)<\/title>/i)?.[1] ?? '';
    const range = parseNumericRange(title);
    if (!range) return [];
    return [{ url: HIPERBER_PAGE, kind: 'weekly', ...range, embed: `https://drive.google.com/file/d/${id}/preview`, cover: `https://lh3.googleusercontent.com/d/${id}=w600`, pages: [] }];
  },
  async plusfresc() {
    // El de frescos es el semanal; los de temporada, especiales. Fuera el libro de
    // recetas y los folletos de la apertura de una tienda.
    return readEach(parsePlusfrescIndex(await fetchText(PLUSFRESC_INDEX)), async ({ url, title }) => {
      const html = await fetchText(url);
      const range = parseNumericRange(html.replace(/<[^>]+>/g, ' '));
      if (!range || /receptes|inaugura/i.test(title)) return null;
      const fresh = /frescos/i.test(title);
      const pdf = html.match(/option_df_\d+\s*=\s*\{[^;]*?"source":"([^"]+\.pdf)"/)?.[1]?.replace(/\\\//g, '/');
      return {
        url: pdf ?? url,
        kind: fresh ? 'weekly' : 'special',
        label: fresh ? { es: 'Ofertas de frescos', ca: 'Ofertes de frescos' } : sentence(title),
        ...range,
        cover: meta(html, 'og:image'),
        pages: [],
      };
    });
  },
  async froiz() {
    return parseFroizIndex(await fetchText(FROIZ_INDEX)).map(({ title, ...f }) => ({
      ...f,
      kind: /navidad|juguete|catálogo/i.test(title) ? 'special' : 'weekly',
      label: sentence(title.replace(/^Cat[aá]logo\s+(?!de\b)/i, 'Catálogo de ')).replace(/\bfroiz\b/i, 'Froiz'),
      pages: [],
    }));
  },
  async alcampo() {
    const res = await fetch(ALCAMPO_API, { headers: { 'X-Gravitee-Api-Key': ALCAMPO_KEY }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status} en la API de folletos de Alcampo`);
    return readEach(selectAlcampo((await res.json()).publications ?? []), async ({ weekly, label, ...f }) => ({
      ...f,
      kind: weekly ? 'weekly' : 'special',
      ...(weekly ? {} : { label }),
      pages: await publitasPages(f.url),
    }));
  },
  async consum() {
    const flyer = parseConsumIndex(await fetchText(CONSUM_INDEX));
    // Su visor no se deja incrustar: la tarjeta lo abre en otra pestaña.
    return flyer ? [{ url: flyer.url, kind: 'weekly', from: flyer.from, to: null, cover: null, pages: [] }] : [];
  },
  async condis() {
    const { url } = FLYER_STORES.condis;
    return [{ url, kind: 'weekly', from: null, to: null, embed: url, cover: null, pages: [] }];
  },
  async sorli() {
    const html = await fetchText(SORLI_VIEWER);
    // En la descripción va el texto de la portada, cortado: si no llega a las
    // fechas, están en el de la primera página.
    const range = parseCatalanRange(meta(html, 'og:description')) ?? parseCatalanRange(readViewer(html).text);
    if (!range) return [];
    return [{ url: FLYER_STORES.sorli.url, kind: 'weekly', ...range, embed: SORLI_VIEWER, cover: meta(html, 'og:image'), pages: [] }];
  },
};

const cache = new Map();

/** Folletos no caducados de una cadena (una lectura por compilación). */
export function loadFlyers(store) {
  if (!cache.has(store)) {
    cache.set(store, READERS[store]().then((flyers) => withIds(selectFlyers(flyers))).then((flyers) => {
      if (!flyers.length) console.warn(`[folletos] ${store}: ningún folleto vigente con fechas`);
      // Sin visor: la ficha se queda con las fechas y el enlace oficial.
      if (!FLYER_STORES[store].viewer) return flyers.map((f) => ({ ...f, pages: [], embed: null, cover: null }));
      return flyers.map((f) => ({ embed: null, ...f }));
    }).catch((error) => {
      console.warn(`[folletos] No se pudo leer ${store}: ${error.message}`);
      return [];
    }));
  }
  return cache.get(store);
}

/** ¿Se puede ver dentro de QuéFalta? Si no, la tarjeta enlaza a la web oficial (o al PDF). */
export const canView = (flyer) => flyer.pages.length > 0 || !!flyer.embed;

/** «hasta el 16 de diciembre» (ca: «fins a l'11 de desembre»), para folletos sin fecha de inicio. */
function until(to, lang, month) {
  const day = new Date(`${to}T12:00:00Z`).toLocaleDateString(lang === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month, timeZone: 'UTC' }).replace('.', '');
  if (lang !== 'ca') return `hasta el ${day}`;
  return /^(1|11) /.test(day) ? `fins a l'${day}` : `fins al ${day}`;
}

/** Fechas en corto: «30 nov–6 dic» o «7–13 dic». */
export function shortRange({ from, to }, lang = 'es') {
  if (!to) return '';
  if (!from) return until(to, lang, 'short');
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
  if (!to) return '';
  if (!from) return until(to, lang, 'long');
  const locale = lang === 'ca' ? 'ca-ES' : 'es-ES';
  const date = (s) => new Date(`${s}T12:00:00Z`);
  const full = (s) => date(s).toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const start = from.slice(0, 7) === to.slice(0, 7) ? String(date(from).getUTCDate()) : full(from);
  if (lang !== 'ca') return `del ${start} al ${full(to)}`;
  // En catalán, ante 1 y 11 el artículo se apostrofa.
  const elided = (s) => [1, 11].includes(date(s).getUTCDate());
  return `${elided(from) ? "de l'" : 'del '}${start} ${elided(to) ? "a l'" : 'al '}${full(to)}`;
}

const FLYER_NAMES = {
  es: { weekly: 'Folleto de ofertas', food: 'Folleto de alimentación', bazaar: 'Folleto de bazar', other: 'Folleto' },
  ca: { weekly: "Fullet d'ofertes", food: "Fullet d'alimentació", bazaar: 'Fullet de basar', other: 'Fullet' },
};

/** Textos de un folleto para las tarjetas y el visor. */
export function flyerText(flyer, lang = 'es') {
  const up = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const now = lang === 'ca' ? 'Fullet actual' : 'Folleto actual';
  const label = typeof flyer.label === 'object' && flyer.label ? flyer.label[lang] : flyer.label;
  const name = flyer.format ? `${lang === 'ca' ? 'Fullet' : 'Folleto'} ${up(flyer.format)}` : label ?? FLYER_NAMES[lang][flyer.kind];
  const day = flyer.to && new Date(`${flyer.to}T12:00:00Z`).toLocaleDateString(lang === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const elided = /^(1|11) /.test(day);
  const dates = longRange(flyer, lang);
  return {
    name,
    title: flyer.format ? `${name} · ${FLYER_ZONES[flyer.zone][lang]}` : name,
    dates: up(dates) || now,
    short: up(shortRange(flyer, lang)) || now,
    expiry: !day ? '' : lang === 'ca' ? `Caduca ${elided ? "l'" : 'el '}${day}` : `Caduca el ${day}`,
  };
}

/** Nombre con el que se busca el folleto de cada cadena. */
export const flyerStoreName = (store, name) => (store === 'esclat' ? 'Bonpreu Esclat' : name);
