// Páginas de categoría de cada cadena: /supermercados/<súper>/<categoría>/.
//
// Se consultan UNA vez al compilar, como las ofertas (ver ofertasSeo.js): el
// catálogo entero de la cadena en su CP de referencia, agrupado por categoría
// raíz (las de primer nivel de la cadena) y, dentro, por subcategoría. Así cada
// producto queda a un enlace HTML de la página de su cadena, y búsquedas como
// «yogures mercadona» tienen página de destino. Plan: docs/PLAN-ESTRUCTURA-WEB.md, fase 2.

import { REFERENCE_CP, STORES } from '../data/comparadorZonas.js';
import { CATALAN_PRODUCTS, TABLES, apiConfigured, locationFilter, fetchCategoryTree, fetchStoreProducts, restAll, toProduct, valid } from './comparadorApi.js';
import { catalogSlug } from './rutas.js';

const PAGE_ROWS = 1000;
const RETRIES = 4;
const CONCURRENCY = 4;
/** Productos por página de categoría. */
export const PER_PAGE = 96;
/** Por debajo, la categoría se publica pero con noindex (poco contenido). */
export const MIN_INDEXABLE = 12;
/** Media de productos por categoría raíz a partir de la cual se baja un nivel. */
const DEEP_AVERAGE = 400;

// Raíces que agrupan por campaña, no por tipo de producto (igual que en las ofertas).
const THEMATIC = /novedad|navidad|nadal|km ?0|solidari|ofert|promo|black friday|ahorro|estalvi|dietas|intoleranc|temporada|especial/i;

// Subpáginas de cada cadena que ya existen o están previstas: una categoría no
// puede llamarse igual.
const RESERVED = new Set(['ofertas', 'bajadas', 'marca-blanca', 'novedades', 'tiendas', 'festivos', 'p', 'datos', 'categorias']);
const RESERVED_CA = new Set(['ofertes', 'baixades', 'marca-blanca', 'novetats', 'botigues', 'p', 'dades', 'categories']);

/**
 * Cadenas cuyas categorías se ven con el catálogo interactivo (lateral +
 * tarjetas, ver components/categorias/CategoryPage.astro) y cuyas subcategorías
 * tienen página propia: /supermercados/<súper>/<categoría>/<subcategoría>/.
 * En pruebas: solo Mercadona.
 */
export const CATALOG_VIEW = new Set(['mercadona']);

/**
 * Cadenas con páginas de categoría también en catalán (/ca/supermercats/…): las
 * que publican los productos en catalán. En las demás, la página en catalán
 * repetiría la castellana con otro título (contenido duplicado).
 */
export const CA_STORES = CATALAN_PRODUCTS;

/** «Aceite, especias y salsas» → «aceite-especias-y-salsas». */
export const slugify = (s) => (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/ñ/g, 'n').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const cap = (s) => s.charAt(0).toLocaleUpperCase('es') + s.slice(1);

async function withRetries(fn) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
}

async function pool(tasks, size) {
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < tasks.length) {
      const task = tasks[next];
      next += 1;
      await task();
    }
  }));
}

/** Categoría de cualquier nivel → { root, sub } (ids de su raíz y de su hija de primer nivel). */
async function placeMap(store, tree, cp) {
  const map = new Map();
  for (const root of tree) {
    map.set(root.id, { root: root.id, sub: null });
    for (const child of root.children) map.set(child.id, { root: root.id, sub: child.id });
  }
  // Niveles más profundos: se sube por parent_id (Lidl y Mercadona no tienen más).
  if (store !== 'lidl' && store !== 'mercadona') {
    const rows = await withRetries(() => restAll(`${TABLES[store]}_categories?select=id,parent_id${locationFilter(store, cp) ? `&${locationFilter(store, cp)}` : ''}&order=id`));
    const parent = new Map(rows.map((r) => [String(r.id), r.parent_id == null ? null : String(r.parent_id)]));
    for (const id of parent.keys()) {
      if (map.has(id)) continue;
      let node = id;
      for (let depth = 0; node && !map.has(node) && depth < 10; depth += 1) node = parent.get(node);
      if (node && map.has(node)) map.set(id, map.get(node));
    }
  }
  return map;
}

async function load(store) {
  if (!apiConfigured) {
    throw new Error('Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY: no se pueden generar las categorías.');
  }
  const cp = REFERENCE_CP[store];
  const tree = await withRetries(() => fetchCategoryTree(store, cp, undefined, 'es'));
  const place = await placeMap(store, tree, cp);
  // Catalán: nombres de categoría (si la cadena los publica) y de producto.
  const ca = CA_STORES.has(store);
  const caNames = new Map();
  if (ca) {
    for (const root of await withRetries(() => fetchCategoryTree(store, cp, undefined, 'ca'))) {
      caNames.set(root.id, root.name);
      for (const child of root.children) caNames.set(child.id, child.name);
    }
  }
  const nameCa = (node) => cap(caNames.get(node.id) ?? node.name);
  const catCol = store === 'mercadona' ? 'category_id' : 'category_ids';

  const rows = [];
  for (let offset = 0; ; offset += PAGE_ROWS) {
    const res = await withRetries(() => fetchStoreProducts({ store, cp, order: 'name', offset, limit: PAGE_ROWS, extraCols: catCol, lang: ca ? 'ca' : 'es' }));
    rows.push(...res.rows);
    if (res.rowCount < PAGE_ROWS) break;
  }

  // Producto → raíz (la primera que no sea de campaña) y subcategoría.
  const byRoot = new Map();
  const seen = new Set();
  for (const r of rows) {
    const p = toProduct(store, r, cp, 'es');
    if (!valid(p) || seen.has(p.id)) continue;
    seen.add(p.id);
    const ids = (r.category_ids ?? (r.category_id != null ? [r.category_id] : [])).map(String);
    const places = ids.map((id) => place.get(id)).filter(Boolean);
    const rootName = (id) => tree.find((t) => t.id === id)?.name ?? '';
    const chosen = places.find((pl) => !THEMATIC.test(rootName(pl.root))) ?? null;
    if (!chosen) continue; // solo en raíces de campaña, o sin categoría conocida
    const sub = chosen.sub ?? places.find((pl) => pl.root === chosen.root && pl.sub)?.sub ?? null;
    if (!byRoot.has(chosen.root)) byRoot.set(chosen.root, []);
    byRoot.get(chosen.root).push({
      id: p.id, store, label: p.label, format: p.format, price: p.price, ppu: p.ppu, unit: p.unit, image: p.image,
      offer: p.offer?.badge ?? null, sub,
      ...(ca ? { labelCa: toProduct(store, r, cp, 'ca').label } : {}),
    });
  }

  // Nivel de las páginas: el primero de la cadena, salvo que sus categorías sean
  // tan amplias («Frescos», «Alimentación») que nadie las busca. Entonces cada
  // subcategoría («Carne», «Aceites») tiene su página.
  const roots = tree.filter((root) => byRoot.get(root.id)?.length && !THEMATIC.test(root.name));
  const perRoot = roots.reduce((sum, root) => sum + byRoot.get(root.id).length, 0) / Math.max(1, roots.length);
  const deep = perRoot > DEEP_AVERAGE;

  const makeSlugger = (reserved) => {
    const used = new Set();
    return (name, parentName, id) => {
      let slug = slugify(name) || `categoria-${id}`;
      if ((reserved.has(slug) || used.has(slug)) && parentName) slug = `${slug}-${slugify(parentName)}`;
      if (reserved.has(slug) || used.has(slug)) slug = `${slug}-${id}`;
      used.add(slug);
      return slug;
    };
  };
  const slugFor = makeSlugger(RESERVED);
  const slugForCa = makeSlugger(RESERVED_CA);
  // Campos en catalán de una categoría (solo en las cadenas de CA_STORES).
  const caFields = (node, parent) => (ca
    ? { nameCa: nameCa(node), slugCa: slugForCa(nameCa(node), parent ? nameCa(parent) : null, node.id), ...(parent ? { parentCa: nameCa(parent) } : {}) }
    : {});
  const byName = (a, b) => a.label.localeCompare(b.label, 'es');
  const categories = [];
  const subPages = [];
  // Con subcategorías como páginas, cada categoría padre («Frescos») tiene la
  // suya con la lista de sus subcategorías. Sus slugs van primero.
  const hubs = deep
    ? roots.filter((root) => root.children.length).map((root) => ({ id: root.id, slug: slugFor(root.name, null, root.id), name: cap(root.name), ...caFields(root), children: [] }))
    : [];
  const hubOf = new Map(hubs.map((h) => [h.id, h]));
  for (const root of roots) {
    const items = byRoot.get(root.id);
    const subOrder = new Map(root.children.map((c, i) => [c.id, i]));
    const subName = Object.fromEntries(root.children.map((c) => [c.id, cap(c.name)]));
    const subNameCa = ca ? Object.fromEntries(root.children.map((c) => [c.id, nameCa(c)])) : {};
    if (deep && root.children.length) {
      // Una página por subcategoría; lo que no tiene subcategoría no se pagina.
      for (const child of root.children) {
        const list = items.filter((i) => i.sub === child.id).sort(byName).map((i) => ({ ...i, sub: null }));
        if (!list.length) continue;
        const hub = hubOf.get(root.id);
        const category = {
          id: child.id, slug: slugFor(child.name, root.name, child.id), name: cap(child.name), parent: cap(root.name),
          parentSlug: hub.slug, ...caFields(child, root), ...(ca ? { parentSlugCa: hub.slugCa } : {}),
          count: list.length, subs: [], subName: {}, subNameCa: {}, items: list,
        };
        categories.push(category);
        hub.children.push({ slug: category.slug, name: category.name, slugCa: category.slugCa, nameCa: category.nameCa, count: category.count });
      }
      continue;
    }
    // Subcategorías en el orden de la cadena; dentro, por nombre.
    items.sort((a, b) => (subOrder.get(a.sub) ?? 1e6) - (subOrder.get(b.sub) ?? 1e6) || byName(a, b));
    const subs = root.children
      .map((c) => ({ id: c.id, name: cap(c.name), ...(ca ? { nameCa: nameCa(c) } : {}), count: items.filter((i) => i.sub === c.id).length }))
      .filter((sub) => sub.count > 0);
    const category = {
      id: root.id, slug: slugFor(root.name, null, root.id), name: cap(root.name), parent: null, ...caFields(root),
      count: items.length, subs, subName, subNameCa, items,
    };
    categories.push(category);
    // Subcategorías con página propia, bajo la de su categoría:
    // /supermercados/<súper>/<categoría>/<subcategoría>/.
    if (CATALOG_VIEW.has(store) && subs.length > 1) {
      const subSlug = (name, id) => {
        const slug = slugify(name) || `subcategoria-${id}`;
        return /^\d+$/.test(slug) ? `${slug}-${id}` : slug; // un número sería una página (/2/)
      };
      for (const sub of subs) {
        const node = root.children.find((c) => c.id === sub.id);
        subPages.push({
          id: sub.id, slug: `${category.slug}/${subSlug(sub.name, sub.id)}`, name: sub.name,
          parent: category.name, parentSlug: category.slug,
          ...(ca ? {
            nameCa: sub.nameCa, slugCa: `${category.slugCa}/${subSlug(sub.nameCa, sub.id)}`,
            parentCa: category.nameCa, parentSlugCa: category.slugCa,
          } : {}),
          count: sub.count, subs: [], subName: {}, subNameCa: {},
          items: items.filter((i) => i.sub === node.id).map((i) => ({ ...i, sub: null })),
        });
      }
    }
  }
  for (const hub of hubs) hub.count = hub.children.reduce((sum, c) => sum + c.count, 0);
  return {
    store, slug: catalogSlug(store), updated: new Date().toISOString().slice(0, 10), ca,
    categories, hubs: hubs.filter((h) => h.children.length), subPages,
  };
}

const cache = new Map();

/** Categorías de una cadena con sus productos. Una sola carga por compilación. */
export function loadCategorias(store) {
  if (!cache.has(store)) cache.set(store, load(store).catch((error) => { cache.delete(store); throw error; }));
  return cache.get(store);
}

let allCached = null;

/** Las de todas las cadenas (store → datos), de pocas en pocas. */
export function loadAllCategorias() {
  allCached ??= (async () => {
    const out = new Map();
    await pool(STORES.map(({ key }) => async () => { out.set(key, await loadCategorias(key)); }), CONCURRENCY);
    return out;
  })().catch((error) => { allCached = null; throw error; });
  return allCached;
}

/**
 * En `astro dev` las categorías no se generan (cargarlas tarda); con
 * QF_DEV_CATEGORIAS=mercadona[,lidl…] se generan solo las de esas cadenas,
 * para probar las páginas sin compilar la web entera.
 */
export const devCategoryStores = () => {
  if (!import.meta.env?.DEV) return null;
  const list = (process.env.QF_DEV_CATEGORIAS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return new Set(list);
};

/** Ruta de una categoría (página 1 sin número); en catalán, /ca/supermercats/… con su slug catalán. */
export const categoryPath = (store, slug, page = 1, lang = 'es') =>
  `${lang === 'ca' ? '/ca/supermercats' : '/supermercados'}/${catalogSlug(store)}/${slug}/${page > 1 ? `${page}/` : ''}`;

/** Producto → { name, url } de su categoría, para las migas de la ficha (o null). */
export async function categoryOfProduct(store, id, lang = 'es') {
  if (import.meta.env?.DEV) return null;
  const data = await loadCategorias(store);
  if (lang === 'ca' && !data.ca) return null;
  if (!data.index) {
    data.index = new Map();
    for (const c of data.categories) for (const i of c.items) data.index.set(i.id, c);
  }
  const c = data.index.get(String(id));
  if (!c) return null;
  return lang === 'ca' ? { name: c.nameCa, url: categoryPath(store, c.slugCa, 1, 'ca') } : { name: c.name, url: categoryPath(store, c.slug) };
}

/**
 * Categoría del catálogo interactivo (id de la cadena) → su página, para que
 * elegirla en el lateral abra la página en vez de añadir ?cat= a la URL.
 * Subcategoría dentro de una página de categoría: a su sección (#sub-<id>).
 */
export function categoryLinks(data, lang = 'es') {
  if (lang === 'ca' && !data.ca) return null;
  const slugOf = (node) => (lang === 'ca' ? node.slugCa : node.slug);
  const links = {};
  for (const hub of data.hubs ?? []) links[hub.id] = categoryPath(data.store, slugOf(hub), 1, lang);
  for (const sub of data.subPages ?? []) links[sub.id] = categoryPath(data.store, slugOf(sub), 1, lang);
  for (const c of data.categories) {
    links[c.id] = categoryPath(data.store, slugOf(c), 1, lang);
    c.items.forEach((item, i) => {
      if (item.sub && !links[item.sub]) links[item.sub] = `${categoryPath(data.store, slugOf(c), Math.floor(i / PER_PAGE) + 1, lang)}#sub-${item.sub}`;
    });
  }
  return links;
}

/**
 * Rutas de las páginas de categoría (getStaticPaths) en un idioma: categorías
 * paginadas y categorías padre. En catalán, solo las cadenas de CA_STORES.
 */
export async function categoryStaticPaths(lang = 'es') {
  const dev = devCategoryStores();
  if (dev && !dev.size) return [];
  const all = dev
    ? new Map(await Promise.all([...dev].map(async (store) => [store, await loadCategorias(store)])))
    : await loadAllCategorias();
  const ca = lang === 'ca';
  const paths = [];
  for (const [store, data] of all) {
    if (ca && !data.ca) continue;
    const base = { store, lang, hasCa: data.ca, updated: data.updated };
    for (const category of data.categories) {
      const pages = Math.max(1, Math.ceil(category.items.length / PER_PAGE));
      for (let page = 1; page <= pages; page += 1) {
        paths.push({
          params: { store: data.slug, categoria: ca ? category.slugCa : category.slug, pagina: page > 1 ? String(page) : undefined },
          props: { ...base, category, siblings: data.categories, page, pages },
        });
      }
    }
    // Subcategorías con página propia (CATALOG_VIEW): /<categoría>/<subcategoría>/[n/].
    for (const sub of data.subPages ?? []) {
      const [categoria, subSlug] = (ca ? sub.slugCa : sub.slug).split('/');
      const siblings = data.subPages.filter((s) => s.parentSlug === sub.parentSlug);
      const pages = Math.max(1, Math.ceil(sub.items.length / PER_PAGE));
      for (let page = 1; page <= pages; page += 1) {
        paths.push({
          params: { store: data.slug, categoria, pagina: page > 1 ? `${subSlug}/${page}` : subSlug },
          props: { ...base, category: sub, siblings, page, pages },
        });
      }
    }
    // Categorías padre («Frescos»), cuando las páginas son sus subcategorías.
    for (const hub of data.hubs) {
      paths.push({
        params: { store: data.slug, categoria: ca ? hub.slugCa : hub.slug, pagina: undefined },
        props: { ...base, hub, hubs: data.hubs },
      });
    }
  }
  return paths;
}
