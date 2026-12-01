import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { groupOfferCategories, offerCategoryPath } from '../src/lib/ofertasCategorias.js';
import { OFFER_PAGES, KIND_ORDER } from '../src/lib/ofertas.js';

const rows = [
  { i: 'a', n: 'Agua', p: 1, w: 2, k: 'rebaja', b: '−50 %' },
  { i: 'b', n: 'Zumo', p: 2, k: 'segunda', b: '2ª ud. −50 %' },
];
const catalog = {
  hubs: [{ id: 'root', name: 'Alimentación', slug: 'alimentacion' }],
  categories: [
    { id: '1', name: 'Bebidas', slug: 'bebidas', nameCa: 'Begudes', slugCa: 'begudes', parent: 'Alimentación', parentSlug: 'alimentacion', items: [{ id: 'a' }, { id: 'b' }] },
    { id: '2', name: 'Sin ofertas', slug: 'sin-ofertas', items: [{ id: 'c' }] },
  ],
  subPages: [{ id: '11', name: 'Agua', slug: 'bebidas/agua', parentSlug: 'bebidas', items: [{ id: 'a' }] }],
};
const groups = groupOfferCategories(catalog, rows);
assert.deepEqual(groups.map((g) => g.count), [2, 2, 1]);
assert.deepEqual(groups[1].rows, rows); // Conserva también promociones sin precio anterior.
assert.deepEqual(groupOfferCategories(catalog, []), []);
for (const { store, slug } of OFFER_PAGES) {
  assert.equal(offerCategoryPath(store, groups[1]), `/supermercados/${slug}/ofertas/bebidas/`);
  assert.equal(offerCategoryPath(store, groups[1], 'ca'), `/ca/supermercats/${slug}/ofertes/begudes/`);
}
assert.equal(offerCategoryPath('esclat', groups[2]), '/supermercados/bonpreu/ofertas/bebidas/agua/');

// Ejecutar las rutas reales con datos controlados, sin consultar ni escribir en Supabase.
const result = await build({
  entryPoints: ['src/lib/ofertasCategoriasSeo.js'], bundle: true, platform: 'node', format: 'esm', write: false,
  plugins: [{ name: 'catalog-fixtures', setup(b) {
    // La vista previa del catálogo puede estar limitada a Mercadona; las ofertas
    // siguen enlazando categorías de todas las cadenas y deben generar sus rutas.
    b.onLoad({ filter: /[\\/]categoriasSeo\.js$/ }, () => ({ contents: `export const devCategoryStores = () => new Set(['mercadona']); export const loadCategorias = async () => (${JSON.stringify(catalog)});` }));
    b.onLoad({ filter: /[\\/]ofertasSeo\.js$/ }, () => ({ contents: `export const loadOfertas = async (store) => ({ rows: store === 'aldi' ? [] : ${JSON.stringify(rows)} });` }));
  } }],
});
const module = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
for (const lang of ['es', 'ca']) {
  const paths = await module.offerCategoryStaticPaths(lang);
  assert.equal(paths.length, (OFFER_PAGES.length - 1) * 3);
  assert.ok(!paths.some((p) => p.props.store === 'aldi'));
  assert.ok(paths.some((p) => p.params.store === 'bonpreu' && p.props.store === 'esclat'));
  assert.ok(paths.some((p) => p.params.categoria === (lang === 'ca' ? 'begudes' : 'bebidas')));
  for (const { store, slug } of OFFER_PAGES.filter(({ store }) => store !== 'aldi')) {
    const path = paths.find((p) => p.params.store === slug && p.params.categoria === (lang === 'ca' ? 'begudes' : 'bebidas'));
    assert.ok(path, `Falta la categoría de ${store} en ${lang}`);
    assert.equal(path.props.store, store);
    assert.deepEqual(path.props.category.rows, rows);
  }
  for (const p of paths) {
    assert.ok(p.props.category.rows.length);
    assert.ok(p.params.categoria && !p.params.categoria.includes('undefined'));
  }
}
assert.deepEqual(await module.loadOfferCategories('mercadona'), []);
assert.deepEqual(KIND_ORDER.filter((kind) => groups[1].rows.some((r) => r.k === kind)), ['rebaja', 'segunda']);
console.log(`OK: rutas ES/CA de ${OFFER_PAGES.length} cadenas, categorías y padres, promociones mixtas y exclusión de vacías`);
