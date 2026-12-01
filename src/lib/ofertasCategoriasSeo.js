import { loadCategorias } from './categoriasSeo.js';
import { loadOfertas } from './ofertasSeo.js';
import { groupOfferCategories } from './ofertasCategorias.js';
import { OFFER_PAGES, CATALOG_OFFERS } from './ofertas.js';

const cache = new Map();

export function loadOfferCategories(store) {
  if (!CATALOG_OFFERS[store]) return Promise.resolve([]);
  if (!cache.has(store)) cache.set(store, (async () => {
    const offers = await loadOfertas(store);
    if (!offers.rows.length) return [];
    const catalog = await loadCategorias(store);
    return groupOfferCategories(catalog, offers.rows);
  })().catch((error) => { cache.delete(store); throw error; }));
  return cache.get(store);
}

export async function offerCategoryStaticPaths(lang = 'es') {
  // El menú enlaza todas las cadenas también en desarrollo; el filtro del
  // catálogo general no debe dejar estas categorías sin página.
  const stores = OFFER_PAGES;
  const paths = [];
  // Limitar consultas simultáneas durante la compilación.
  for (let i = 0; i < stores.length; i += 4) {
    const batch = await Promise.all(stores.slice(i, i + 4).map(async ({ store, slug }) => {
      const categories = await loadOfferCategories(store);
      return categories.map((category) => ({
        params: { store: slug, categoria: lang === 'ca' ? category.slugCa : category.slug },
        props: { store, category },
      }));
    }));
    paths.push(...batch.flat());
  }
  return paths;
}
