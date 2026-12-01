// Migas de pan de la ficha de producto. Las usan la página compilada (para el
// BreadcrumbList) y la isla ProductPage (lo visible): al salir de la misma
// función, lo que ve el usuario y lo que lee Google no pueden diferir.
//
// Inicio › Supermercados › <Cadena> › <Categoría> › <Producto>
// La categoría solo si tiene página propia (lib/categoriasSeo.js). Si no, en las
// fichas de marca propia va el listado de marca blanca en su lugar.

import { STORE_BY_KEY } from '../data/comparadorZonas.js';
import { catalogPath } from './rutas.js';

const LABELS = {
  es: { home: 'Inicio', homeUrl: '/', stores: 'Supermercados', storesUrl: '/supermercados/' },
  ca: { home: 'Inici', homeUrl: '/ca/comparador/', stores: 'Supermercats', storesUrl: '/ca/supermercats/' },
};

/** [{ name, url }] de la ficha; la última (el producto) sin url. */
export function productCrumbs({ store, label, own = false, category = null, lang = 'es' }) {
  const L = LABELS[lang] ?? LABELS.es;
  const crumbs = [
    { name: L.home, url: L.homeUrl },
    { name: L.stores, url: L.storesUrl },
  ];
  const info = STORE_BY_KEY[store];
  if (info) {
    crumbs.push({ name: info.name, url: catalogPath(store, lang) });
    // Categoría (en catalán también, si la cadena tiene páginas en catalán);
    // el listado de marca blanca solo existe en castellano.
    if (category?.url) crumbs.push({ name: category.name, url: category.url });
    else if (own && lang === 'es') crumbs.push({ name: 'Marca blanca', url: `${catalogPath(store, 'es')}marca-blanca/` });
  }
  if (label) crumbs.push({ name: label, url: null });
  return crumbs;
}

/** BreadcrumbList de schema.org a partir de las migas; `pageUrl` para la última. */
export function breadcrumbSchema(crumbs, site, pageUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: new URL(c.url ?? pageUrl, site).href,
    })),
  };
}
