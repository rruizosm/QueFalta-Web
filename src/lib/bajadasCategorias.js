import { dropsPagePath } from './bajadas.js';

/** Reutiliza los slugs y la pertenencia del catálogo, sin inventar categorías. */
export function groupDropCategories(catalog, rows) {
  const hubs = (catalog.hubs ?? []).map((hub) => ({
    ...hub,
    items: catalog.categories.filter((c) => c.parentSlug === hub.slug).flatMap((c) => c.items),
  }));
  return [...hubs, ...catalog.categories, ...(catalog.subPages ?? [])].flatMap((category) => {
    const ids = new Set(category.items.map((p) => String(p.id)));
    const matches = rows.filter((row) => ids.has(String(row.i)));
    return matches.length ? [{
      ...category,
      nameCa: category.nameCa ?? category.name,
      slugCa: category.slugCa ?? category.slug,
      parentCa: category.parentCa ?? category.parent,
      parentSlugCa: category.parentSlugCa ?? category.parentSlug,
      items: undefined, rows: matches, count: matches.length,
    }] : [];
  });
}

export const dropCategoryPath = (store, category, lang = 'es') =>
  `${dropsPagePath(store, lang)}${lang === 'ca' ? category.slugCa : category.slug}/`;
