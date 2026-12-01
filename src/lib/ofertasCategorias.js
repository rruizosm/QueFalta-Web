import { offersPagePath } from './ofertas.js';

export { groupDropCategories as groupOfferCategories } from './bajadasCategorias.js';

export const offerCategoryPath = (store, category, lang = 'es') =>
  `${offersPagePath(store, lang)}${lang === 'ca' ? category.slugCa : category.slug}/`;
