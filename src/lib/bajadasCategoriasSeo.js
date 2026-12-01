import { loadCategorias } from './categoriasSeo.js';
import { loadBajadas } from './ofertasSeo.js';
import { groupDropCategories } from './bajadasCategorias.js';
import { DROP_PAGES, hasDrops } from './bajadas.js';

const cache = new Map();

export function loadDropCategories(store) {
  if (!hasDrops(store)) return Promise.resolve([]);
  if (!cache.has(store)) cache.set(store, (async () => {
    const drops = await loadBajadas(store);
    if (!drops.rows.length) return [];
    const catalog = await loadCategorias(store);
    return groupDropCategories(catalog, drops.rows);
  })().catch((error) => { cache.delete(store); throw error; }));
  return cache.get(store);
}

export async function dropCategoryStaticPaths(lang = 'es') {
  // El menú enlaza todas las cadenas también en desarrollo; el filtro del
  // catálogo general no debe dejar estas categorías sin página.
  const stores = DROP_PAGES;
  const paths = [];
  // Limitar consultas simultáneas durante la compilación.
  for (let i = 0; i < stores.length; i += 4) {
    const batch = await Promise.all(stores.slice(i, i + 4).map(async ({ store, slug }) => {
      const categories = await loadDropCategories(store);
      return categories.map((category) => ({
        params: { store: slug, categoria: lang === 'ca' ? category.slugCa : category.slug },
        props: { store, category },
      }));
    }));
    paths.push(...batch.flat());
  }
  return paths;
}
