// Cifras de la semana de una cadena para el SEO de sus páginas principales
// (catálogo, ofertas y bajadas): títulos y descripciones con fecha, resumen
// escrito en el HTML, preguntas con datos y esquema CollectionPage. Todo sale de
// las mismas cargas que ya usan /ofertas/ y /bajadas/ (una por compilación).

import { loadBajadas, loadOfertas } from './ofertasSeo.js';
import { loadOfferCategories } from './ofertasCategoriasSeo.js';
import { loadDropCategories } from './bajadasCategoriasSeo.js';
import { CATALOG_OFFERS, offersPagePath, unpackOffer } from './ofertas.js';
import { dropsPagePath, hasDrops } from './bajadas.js';
import { offerCategoryPath } from './ofertasCategorias.js';
import { dropCategoryPath } from './bajadasCategorias.js';
import { productPath } from './productoApi.js';
import { isGenerated } from './fichas.js';
import { euro } from './preciosFormato.js';

/** Con menos productos la página de ofertas o bajadas va con noindex. */
export const MIN_ITEMS = 10;
const TOP = 10;
const SECTIONS = 5;

const locale = (lang) => (lang === 'ca' ? 'ca-ES' : 'es-ES');

export const count = (n, lang = 'es') => n.toLocaleString(locale(lang));

const date = (iso, lang, options) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(lang), options);
};

/** «1 de diciembre de 2026». */
export const longDate = (iso, lang = 'es') => date(iso, lang, { day: 'numeric', month: 'long', year: 'numeric' });

/** «el 5 de diciembre de 2026»; en catalán, «l’1» y «l’11». */
export const onDate = (iso, lang = 'es') => {
  const article = lang === 'ca' && /-(01|11)$/.test(iso) ? 'l’' : 'el ';
  return `${article}${longDate(iso, lang)}`;
};

/** «diciembre 2026», como se busca («catálogo Carrefour diciembre 2026»). */
export const monthYear = (iso, lang = 'es') =>
  `${date(iso, lang, { month: 'long' }).replace(/^(de |d['’])/, '')} ${iso.slice(0, 4)}`;

/** En catalán, «de Carrefour» pero «d'Aldi». */
export const de = (name, lang = 'es') =>
  (lang === 'ca' && /^h?[aeiouàèéíòóú]/i.test(name) ? `d'${name}` : `de ${name}`);

async function side(store, lang, mode) {
  const drops = mode === 'bajadas';
  const [data, categories] = await Promise.all([
    (drops ? loadBajadas : loadOfertas)(store),
    (drops ? loadDropCategories : loadOfferCategories)(store),
  ]);
  const path = drops ? dropCategoryPath : offerCategoryPath;
  const items = data.top.slice(0, TOP).map((row) => {
    const p = unpackOffer(row, store, lang);
    // Solo se enlaza la ficha con dirección propia (la que se indexa).
    const link = isGenerated(store, p.id) ? productPath(store, p.id, lang) : null;
    return {
      id: p.id,
      label: p.label,
      format: p.format,
      price: p.price,
      was: p.offer.was,
      pct: p.pct,
      badge: p.offer.badge,
      href: link && !link.includes('?') ? link : null,
    };
  });
  const sections = categories
    .filter((c) => !c.parentSlug)
    .sort((a, b) => b.count - a.count)
    .slice(0, SECTIONS)
    .map((c) => ({ name: lang === 'ca' ? c.nameCa : c.name, count: c.count, href: path(store, c, lang) }));
  return {
    href: drops ? dropsPagePath(store, lang) : offersPagePath(store, lang),
    total: data.total,
    maxPct: items[0]?.pct || null,
    items,
    sections,
  };
}

/** { updated, offers, drops }; una parte es null si no hay página que merezca enlace. */
export async function loadResumen(store, lang = 'es') {
  const [offers, drops] = await Promise.all([
    CATALOG_OFFERS[store] ? side(store, lang, 'ofertas') : null,
    hasDrops(store) ? side(store, lang, 'bajadas') : null,
  ]);
  const worth = (s) => (s && s.total >= MIN_ITEMS ? s : null);
  return {
    // Fecha de la compilación: la web se regenera tras cada sync del catálogo.
    updated: new Date().toISOString().slice(0, 10),
    offers: worth(offers),
    drops: worth(drops),
  };
}

/** «Producto X (−40 %, 1,20 €, antes 2,00 €)». */
export const itemPhrase = (item, lang = 'es') => {
  const parts = [
    item.pct ? `−${item.pct} %` : item.badge,
    euro(item.price),
    item.was ? `${lang === 'ca' ? 'abans' : 'antes'} ${euro(item.was)}` : null,
  ].filter(Boolean);
  return `${item.label} (${parts.join(', ')})`;
};

/** CollectionPage con la lista de los productos destacados que tienen ficha. */
export function collectionSchema({ site, url, name, description, updated, lang, items = [] }) {
  const listed = items.filter((i) => i.href);
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: new URL(url, site).href,
    name,
    description,
    inLanguage: lang,
    dateModified: updated,
    ...(listed.length ? {
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: listed.length,
        itemListElement: listed.map((item, i) => ({
          '@type': 'ListItem', position: i + 1, name: item.label, url: new URL(item.href, site).href,
        })),
      },
    } : {}),
  };
}
