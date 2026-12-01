import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { groupDropCategories, dropCategoryPath } from '../src/lib/bajadasCategorias.js';
import { DROP_PAGES } from '../src/lib/bajadas.js';

const catalog = {
  categories: [
    { id: '1', slug: 'bebidas', slugCa: 'begudes', items: [{ id: 'a' }, { id: 'b' }] },
    { id: '2', slug: 'sin-bajadas', items: [{ id: 'c' }] },
  ],
  subPages: [{ id: '11', slug: 'bebidas/agua', slugCa: 'begudes/aigua', parentSlug: 'bebidas', items: [{ id: 'a' }] }],
};
const rows = [{ i: 'a', p: 1, w: 2 }, { i: 'b', p: 2, w: 3 }, { i: 'unknown', p: 1, w: 2 }];
const groups = groupDropCategories(catalog, rows);
assert.deepEqual(groups.map((g) => g.count), [2, 1]);
assert.deepEqual(groups[0].rows, rows.slice(0, 2));
assert.deepEqual(groups[1].rows, [rows[0]]);
assert.equal(dropCategoryPath('mercadona', groups[1]), '/supermercados/mercadona/bajadas/bebidas/agua/');
assert.equal(dropCategoryPath('mercadona', groups[1], 'ca'), '/ca/supermercats/mercadona/baixades/begudes/aigua/');
assert.deepEqual(groupDropCategories(catalog, []), []);
assert.equal(rows.length, 3);

// Las cadenas con categorías muy amplias tienen páginas padre sin items.
const deep = groupDropCategories({
  hubs: [{ id: 'root', slug: 'frescos', name: 'Frescos' }, { id: 'empty', slug: 'vacio', name: 'Vacío' }],
  categories: [
    { id: 'child', slug: 'carne', name: 'Carne', parent: 'Frescos', parentSlug: 'frescos', items: [{ id: 'a' }, { id: 'b' }] },
    { id: 'child2', slug: 'pescado', name: 'Pescado', parentSlug: 'frescos', items: [{ id: 'a' }] },
  ],
}, rows);
assert.deepEqual(deep.map((g) => g.count), [2, 2, 1]);
assert.equal(deep[1].parentSlugCa, 'frescos');
assert.equal(deep[1].nameCa, 'Carne');
assert.equal(deep[1].slugCa, 'carne');
// Un producto que pertenece a dos subcategorías no se duplica en el padre.
assert.deepEqual(deep[0].rows, rows.slice(0, 2));
for (const { store, slug } of DROP_PAGES) {
  assert.equal(dropCategoryPath(store, deep[1]), `/supermercados/${slug}/bajadas/carne/`);
  assert.equal(dropCategoryPath(store, deep[1], 'ca'), `/ca/supermercats/${slug}/baixades/carne/`);
}
assert.equal(dropCategoryPath('esclat', deep[1]), '/supermercados/bonpreu/bajadas/carne/');

// Las páginas enlazadas por bajadas deben existir incluso si el catálogo en
// desarrollo está limitado a Mercadona. Sin consultas a la base de datos.
const result = await build({
  entryPoints: ['src/lib/bajadasCategoriasSeo.js'], bundle: true, platform: 'node', format: 'esm', write: false,
  plugins: [{ name: 'catalog-fixtures', setup(b) {
    b.onLoad({ filter: /[\\/]categoriasSeo\.js$/ }, () => ({ contents: `export const devCategoryStores = () => new Set(['mercadona']); export const loadCategorias = async () => (${JSON.stringify(catalog)});` }));
    b.onLoad({ filter: /[\\/]ofertasSeo\.js$/ }, () => ({ contents: `export const loadBajadas = async (store) => ({ rows: store === 'aldi' ? [] : ${JSON.stringify(rows)} });` }));
  } }],
});
const module = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
for (const lang of ['es', 'ca']) {
  const paths = await module.dropCategoryStaticPaths(lang);
  assert.equal(paths.length, DROP_PAGES.filter(({ store }) => store !== 'aldi').length * 2);
  for (const { store, slug } of DROP_PAGES.filter(({ store }) => store !== 'aldi')) {
    const path = paths.find((p) => p.params.store === slug && p.params.categoria === (lang === 'ca' ? 'begudes' : 'bebidas'));
    assert.ok(path, `Falta la categoría de ${store} en ${lang}`);
    assert.equal(path.props.store, store);
    assert.deepEqual(path.props.category.rows, rows.slice(0, 2));
  }
  assert.ok(!paths.some((p) => p.props.store === 'aldi'));
}
console.log(`OK: categorías, padres sin duplicados, precios y rutas ES/CA de ${DROP_PAGES.length} cadenas`);
