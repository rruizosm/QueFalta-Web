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
const output = resolve('outputs/eljamon-review');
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
    b.onLoad({ filter: /tiendasCadenas\.js$/ }, async ({ path }) => ({ contents: (await readFile(path, 'utf8')).replace('export const TIENDA_IDS = Object.keys(TIENDA_CADENAS);', "export const TIENDA_IDS = ['eljamon', 'mercadona'];"), loader: 'js' }));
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
const directory = await pages.loadTiendas('eljamon');
const snapshot = JSON.parse(await readFile(resolve('outputs/eljamon/directory.json'), 'utf8'));
assert.equal(directory.stores.length, snapshot.stores.length);
assert.equal(directory.provinces.length, 7);
assert(directory.stores.every((s) => s.phone == null));
assert(directory.others.some((d) => d.chain.id === 'mercadona'));
assert(directory.stores.some((s) => s.cityRef.others.some((o) => o.chain.id === 'mercadona' && o.stores.length)));
const container = await experimental_AstroContainer.create();
const urls = new Set([directory.chain.base, ...directory.provinces.map((p) => p.url), ...directory.cities.map((c) => c.url), ...directory.stores.map((s) => s.url)]);
const seasonal = directory.stores.find((s) => s.status === 'temp_closed');
const missing = directory.stores.find((s) => !s.originalHours);
const split = directory.stores.find((s) => s.hours.some((d) => d[5]));
const sunday = directory.stores.find((s) => s.hours.some((d) => new Date(`${d[0]}T12:00Z`).getUTCDay() === 0 && d[1] === 'o'));
const unusual = directory.stores.find((s) => s.address.includes('HIDALGO'));
assert(seasonal && missing && split && sunday && unusual);
assert(seasonal.hours.every((d) => d[1] === 'c' && d[4] === 'T'));
assert.equal(missing.hours.length, 0);
assert(directory.stores.every((s) => !s.hours.some((d) => d[0] === '2026-12-08' && d[1] === 'o')));
await writeFile(resolve(output, 'review-paths.json'), JSON.stringify({ paths: [directory.chain.base, split.province.url, split.cityRef.url, split.url, seasonal.url, missing.url, sunday.url, unusual.url] }));
const mercadona = (await pages.page3.getStaticPaths()).find((p) => p.params.store === 'mercadona');
const mercadonaHtml = await container.renderToString(pages.page3.default, {
  params: mercadona.params, props: mercadona.props,
  request: new Request(`https://quefalta.es${mercadona.props.shop.url}`), partial: false,
});
assert(mercadonaHtml.includes('openingHoursSpecification'));
assert(!mercadonaHtml.includes('Horario publicado por El Jamón'));
assert(!mercadonaHtml.includes('href="tel:'));
await writeFile(resolve(output, 'mercadona-regression.html'), mercadonaHtml);
await writeFile(resolve(output, 'styles.css'), [...styles.values()].join('\n'));
const compiledScripts = await Promise.all(browserScripts.map((s) => build({
  stdin: { contents: s.code, loader: 'ts', resolveDir: resolve(s.path, '..') },
  bundle: true, platform: 'browser', format: 'iife', write: false,
  define: { 'import.meta.env': JSON.stringify({ PUBLIC_SUPABASE_URL: process.env.PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY: process.env.PUBLIC_SUPABASE_ANON_KEY }) },
})));
await writeFile(resolve(output, 'browser.js'), compiledScripts.map((s) => s.outputFiles[0].text).join('\n'));
let count = 0;
for (let level = 0; level < 4; level++) {
  const page = pages[`page${level}`];
  const paths = (await page.getStaticPaths()).filter((p) => p.params.store === 'eljamon');
  for (const route of paths) {
    const url = directory.chain.base + ['provincia', 'municipio', 'tienda'].map((key) => route.params[key]).filter(Boolean).map((p) => `${p}/`).join('');
    assert(urls.has(url));
    const html = await container.renderToString(page.default, { params: route.params, props: route.props, request: new Request(`https://quefalta.es${url}`), partial: false });
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, url);
    assert(html.includes(`href="https://quefalta.es${url}"`), `canonical ${url}`);
    assert(html.includes('excepto las clasificadas como Maxico'), `alcance ${url}`);
    assert(!/comprobados a diario/.test(html), `fechas confirmadas ${url}`);
    assert(html.includes('horario habitual'), url);
    assert(!/Listo para comer|href="tel:|"telephone"/.test(html), `servicios o teléfonos ${url}`);
    const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert(schemas.length >= 3, url);
    if (level === 3) {
      const store = schemas.find((s) => s['@type'] === 'GroceryStore');
      assert(store, url); assert.equal(store.openingHoursSpecification, undefined);
      assert.equal(store.telephone, undefined); assert(Number.isFinite(store.geo.latitude) && Number.isFinite(store.geo.longitude));
      assert(html.includes('maps/dir/'), url);
      assert(!html.includes('Horario publicado por Plusfresc'), url);
      if (route.props.shop.originalHours) assert(html.includes('Horario publicado por El Jamón:'), url);
      else assert(html.includes('La fuente oficial no publica un horario para esta tienda'), url);
      if (route.props.shop.status === 'temp_closed') assert(html.includes('Cerrada temporalmente'), url);
    }
    for (const [, href] of html.matchAll(/href="(\/supermercados\/eljamon\/tiendas\/[^"#]*)"/g)) assert(urls.has(href), `enlace roto ${href}`);
    const target = resolve(output, `.${url}`);
    await mkdir(target, { recursive: true });
    await writeFile(resolve(target, 'index.html'), html.replace('</head>', '<link rel="stylesheet" href="/styles.css"></head>').replace('</body>', '<script src="/browser.js"></script></body>'));
    count++;
  }
}
assert.equal(count, urls.size);
console.log(`El Jamón: ${count} páginas (${directory.stores.length} fichas, ${directory.cities.length} localidades, ${directory.provinces.length} provincias y directorio). Canonical, enlaces, JSON-LD, horarios partidos, domingo, festivos, cierre temporal, horario ausente y regresión Mercadona OK.`);
