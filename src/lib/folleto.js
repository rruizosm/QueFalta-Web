// Folleto vigente de Bonpreu i Esclat: su visor oficial vive siempre en la
// misma dirección y cambia de edición cada quince días. Al compilar se leen el
// título y las fechas de validez («Preus vàlids del 3 al 16 de novembre de
// 2026», en la primera página del texto del visor) para anunciarlo en
// /supermercados/bonpreu/ofertas/ y mostrarlo en /supermercados/bonpreu/folleto/
// (src/lib/folletos.js). No se copia nada: las páginas se cargan desde su visor.
// Si falla, la página sale igual con el enlace y sin fechas (no rompe la compilación).

const BASE = 'https://ofertes.bonpreuesclat.cat/.ofertes/';
export const FOLLETO_URL = `${BASE}#page=1`;

const MONTHS_CA = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];

const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** «Preus vàlids del 3 al 16 de novembre de 2026» → { from, to } (ISO) o null. */
export function parseValidity(text) {
  // Ante 1 y 11 el catalán apostrofa: «de l’1 al 14», «del 3 a l’11».
  const m = text.match(/v[àa]lids?\s+(?:del\s+|de\s+l['’]\s*)(\d{1,2})(?:\s+(?:de\s+|d['’])(\p{L}+))?\s+(?:al\s+|a\s+l['’]\s*)(\d{1,2})\s+(?:de\s+|d['’])(\p{L}+)\s+de\s+(\d{4})/iu);
  if (!m) return null;
  const toMonth = MONTHS_CA.indexOf(m[4].toLowerCase()) + 1;
  const fromMonth = m[2] ? MONTHS_CA.indexOf(m[2].toLowerCase()) + 1 : toMonth;
  if (!toMonth || !fromMonth) return null;
  const year = Number(m[5]);
  // Un folleto de finales de diciembre puede acabar en enero.
  const fromYear = fromMonth > toMonth ? year - 1 : year;
  return { from: iso(fromYear, fromMonth, Number(m[1])), to: iso(year, toMonth, Number(m[3])) };
}

async function fetchText(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'QueFalta-web-build' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function load() {
  try {
    const [html, xml] = await Promise.all([
      fetchText(BASE),
      fetchText(`${BASE}publication/contents/text_epub.xml`),
    ]);
    const title = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? null;
    const firstPages = [...xml.matchAll(/<page[^>]*num="(\d+)"[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/page>/g)]
      .slice(0, 3).map((p) => p[2]).join(' ');
    const pages = (xml.match(/<page\b/g) ?? []).length || null;
    // Las imágenes cuelgan de una dirección propia de cada edición (la que da el
    // visor para compartir): la genérica cambia de contenido con el folleto.
    const images = html.match(/https:\/\/[^"]+\/publication\/contents\/media-epub\/pages(?=\/1\/page\.jpg")/)?.[0]
      ?? `${BASE}publication/contents/media-epub/pages`;
    return { url: FOLLETO_URL, title, pages, images, validity: parseValidity(firstPages) };
  } catch (error) {
    console.warn(`[folleto] No se pudo leer el folleto de Bonpreu: ${error.message}`);
    return { url: FOLLETO_URL, title: null, pages: null, images: null, validity: null };
  }
}

let cached = null;

/** Folleto vigente (una lectura por compilación). */
export function loadFolleto() {
  cached ??= load();
  return cached;
}

/**
 * Fechas del folleto en corto para un <title>: «17–30 nov» o «28 dic–10 ene»
 * (en catalán «17–30 nov.» sin el «de»). null si no se pudieron leer.
 */
export function folletoRange(validity, lang = 'es') {
  // Folleto ya caducado al compilar (el visor aún no ha cambiado de edición):
  // mejor sin fechas que con unas viejas. La web se recompila tras el sync de
  // Bonpreu (martes), el mismo día que empieza cada folleto.
  if (!validity || validity.to < new Date().toISOString().slice(0, 10)) return null;
  const locale = lang === 'ca' ? 'ca-ES' : 'es-ES';
  const date = (iso) => new Date(`${iso}T12:00:00Z`);
  const mon = (iso) => date(iso).toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' }).replace(/^(de |d')/, '').replace('.', '');
  const day = (iso) => date(iso).getUTCDate();
  return validity.from.slice(0, 7) === validity.to.slice(0, 7)
    ? `${day(validity.from)}–${day(validity.to)} ${mon(validity.to)}`
    : `${day(validity.from)} ${mon(validity.from)}–${day(validity.to)} ${mon(validity.to)}`;
}
