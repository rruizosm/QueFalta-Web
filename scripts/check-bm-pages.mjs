// Integration check against the public data API. Renders the actual Astro pages
// in a container, without scanning/building the entire product catalogue.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { transform } from '@astrojs/compiler';
import { experimental_AstroContainer } from 'astro/container';

process.loadEnvFile('.env');
const output = resolve('outputs/bm-review');
await mkdir(output, { recursive: true });
const templates = ['index.astro', '[provincia]/index.astro', '[provincia]/[municipio]/index.astro', '[provincia]/[municipio]/[tienda].astro'];
const styles = new Map();
const browserScripts = [];
const bundle = await build({
  stdin: { contents: templates.map((p, i) => `export * as page${i} from './src/pages/supermercados/[store]/tiendas/${p}';`).join('\n')
    + '\nexport { loadTiendas } from "./src/lib/tiendas.js";', resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'esm', packages: 'external', write: false,
  define: { 'import.meta.env': JSON.stringify({ PUBLIC_SUPABASE_URL: process.env.PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY: process.env.PUBLIC_SUPABASE_ANON_KEY }) },
  plugins: [{ name: 'astro-container-pages', setup(b) {
    b.onResolve({ filter: /\?astro&type=style/ }, () => ({ path: 'empty', namespace: 'astro-style' }));
    b.onLoad({ filter: /.*/, namespace: 'astro-style' }, () => ({ contents: '', loader: 'js' }));
    b.onLoad({ filter: /tiendasCadenas\.js$/ }, async ({ path }) => ({ contents: (await readFile(path, 'utf8')).replace('export const TIENDA_IDS = Object.keys(TIENDA_CADENAS);', "export const TIENDA_IDS = ['bm', 'mercadona'];"), loader: 'js' }));
    b.onLoad({ filter: /\.astro$/ }, async ({ path }) => {
      let source = await readFile(path, 'utf8');
      // The standalone container doesn't inherit the site's astro.config.mjs.
      source = source.replaceAll('Astro.site', "new URL('https://quefalta.es')");
      const result = await transform(source, { filename: path.replaceAll('\\', '/'), internalURL: 'astro/compiler-runtime', resultScopedSlot: true, renderScript: true, astroGlobalArgs: JSON.stringify('https://quefalta.es') });
      const errors = result.diagnostics.filter((d) => d.severity === 1);
      assert.equal(errors.length, 0, `${path}: ${JSON.stringify(errors)}`);
      result.css.forEach((css, i) => styles.set(`${path}:${i}`, css));
      for (const s of result.scripts) if (s.type === 'inline') browserScripts.push({ code: s.code, path });
      // The installed compiler emits legacy hydration metadata; these pages
      // contain no hydrated framework components. The current runtime uses
      // build manifests instead, so omit that unused metadata in this harness.
      const code = result.code.replace(/,\s*createMetadata as \$\$createMetadata/, '')
        .replace(/export const \$\$metadata = [\s\S]*?(?=\nconst \$\$)/, '');
      return { contents: code, loader: 'ts' };
    });
    b.onLoad({ filter: /\.css$/ }, async ({ path }) => {
      styles.set(path, await readFile(path, 'utf8'));
      return { contents: '', loader: 'js' };
    });
  } }],
});
const modulePath = resolve(output, 'render.mjs');
await writeFile(modulePath, bundle.outputFiles[0].text);
const pages = await import(pathToFileURL(modulePath));
const directory = await pages.loadTiendas('bm');
const snapshot = JSON.parse(await readFile('outputs/bm/directory.json', 'utf8'));
assert.equal(directory.stores.length, snapshot.stores.length);
assert.equal(directory.provinces.length, 10);
assert(directory.stores.every((s) => s.phone == null));
const corrected = directory.stores.find((s) => s.id === '14138');
assert.equal(corrected.cp, '20720');
assert.equal(corrected.province.code, '20');
assert(!directory.stores.find((s) => s.id === '14541').hours.some((d) => new Date(`${d[0]}T12:00:00Z`).getUTCDay() === 0));
const container = await experimental_AstroContainer.create();
const urls = new Set([directory.chain.base, ...directory.provinces.map((p) => p.url), ...directory.cities.map((c) => c.url), ...directory.stores.map((s) => s.url)]);
const first = directory.stores.find((s) => s.id === '14242');
const paths = [directory.chain.base, first.province.url, first.cityRef.url, first.url, corrected.url, directory.stores.find((s) => s.id === '14541').url];
await writeFile(resolve(output, 'review-paths.json'), JSON.stringify({ paths }));
await writeFile(resolve(output, 'styles.css'), [...styles.values()].join('\n'));
const scripts = await Promise.all(browserScripts.map((s) => build({ stdin: { contents: s.code, loader: 'ts', resolveDir: resolve(s.path, '..') }, bundle: true, platform: 'browser', format: 'iife', write: false, define: { 'import.meta.env': JSON.stringify({ PUBLIC_SUPABASE_URL: process.env.PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY: process.env.PUBLIC_SUPABASE_ANON_KEY }) } })));
await writeFile(resolve(output, 'browser.js'), scripts.map((s) => s.outputFiles[0].text).join('\n'));
let count = 0;
for (let level = 0; level < 4; level++) {
  const page = pages['page' + level];
  const routes = (await page.getStaticPaths()).filter((p) => p.params.store === 'bm');
  for (const route of routes) {
    const url = '/supermercados/bm/tiendas/' + ['provincia', 'municipio', 'tienda'].map((key) => route.params[key]).filter(Boolean).map((p) => p + '/').join('');
    assert(urls.has(url));
    const html = await container.renderToString(page.default, { params: route.params, props: route.props, request: new Request('https://quefalta.es' + url), partial: false });
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, url);
    assert(html.includes('href="https://quefalta.es' + url + '"'), 'canonical ' + url);
    assert(!html.includes('href="tel:') && !html.includes('"telephone"'), 'teléfono ' + url);
    assert(!html.includes('Listo para comer'), url);
    assert(html.includes('calendario publicado'), url);
    assert(html.includes('zona online de referencia'), url);
    const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert(schemas.some((s) => s['@type'] === 'BreadcrumbList'));
    if (level === 3) {
      const shop = schemas.find((s) => s['@type'] === 'GroceryStore');
      assert(shop.geo.latitude && shop.geo.longitude, url);
      assert.equal(shop.openingHoursSpecification, undefined, 'fechas inferidas en schema ' + url);
      assert(html.includes(route.props.shop.officialUrl), 'fuente individual ' + url);
    }
    for (const [, href] of html.matchAll(/href="(\/supermercados\/bm\/tiendas\/[^"#]*)"/g)) assert(urls.has(href), 'enlace roto: ' + href);
    const target = resolve(output, '.' + url);
    await mkdir(target, { recursive: true });
    await writeFile(resolve(target, 'index.html'), html.replace('</head>', '<link rel="stylesheet" href="/styles.css"></head>').replace('</body>', '<script src="/browser.js"></script></body>'));
    count++;
  }
}
assert.equal(count, urls.size);
const mercadona = (await pages.page3.getStaticPaths()).find((p) => p.params.store === 'mercadona');
const legacy = await container.renderToString(pages.page3.default, { params: mercadona.params, props: mercadona.props, request: new Request('https://quefalta.es' + mercadona.props.shop.url), partial: false });
assert(legacy.includes('openingHoursSpecification'));
assert(!legacy.includes('href="tel:'));
console.log('BM: ' + count + ' páginas (' + directory.stores.length + ' fichas, ' + directory.cities.length + ' municipios, 10 provincias y directorio). Canonical, enlaces, schema, teléfonos, mapas y regresión Mercadona OK.');
