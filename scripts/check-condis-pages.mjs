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
const output = resolve('outputs/condis-review');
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
const directory = await pages.loadTiendas('condis');
assert(directory.stores.length >= 740);
assert(directory.stores.every((s) => s.phone == null));
assert.equal(directory.provinces.length, 5);
const container = await experimental_AstroContainer.create();
const urls = new Set([directory.chain.base, ...directory.provinces.map((p) => p.url), ...directory.cities.map((c) => c.url), ...directory.stores.map((s) => s.url)]);
let count = 0;
const css = [...styles.values()].join('\n');
await writeFile(resolve(output, 'styles.css'), css);
const compiledScripts = await Promise.all(browserScripts.map((s) => build({
  stdin: { contents: s.code, loader: 'ts', resolveDir: resolve(s.path, '..') },
  bundle: true, platform: 'browser', format: 'iife', write: false,
  define: { 'import.meta.env': JSON.stringify({ PUBLIC_SUPABASE_URL: process.env.PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY: process.env.PUBLIC_SUPABASE_ANON_KEY }) },
})));
await writeFile(resolve(output, 'browser.js'), compiledScripts.map((s) => s.outputFiles[0].text).join('\n'));
for (let level = 0; level < 4; level++) {
  const page = pages[`page${level}`];
  const paths = (await page.getStaticPaths()).filter((p) => p.params.store === 'condis');
  for (const route of paths) {
    const url = '/supermercados/condis/tiendas/' + ['provincia', 'municipio', 'tienda'].map((key) => route.params[key]).filter(Boolean).map((p) => `${p}/`).join('');
    assert(urls.has(url));
    const html = await container.renderToString(page.default, { params: route.params, props: route.props, request: new Request(`https://quefalta.es${url}`), partial: false });
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, url);
    assert(html.includes(`href="https://quefalta.es${url}"`), `canonical ${url}`);
    assert(!/900167167|935653400/.test(html), `teléfono compartido sin verificar en ${url}`);
    assert(html.includes('no representa el total de la red Condis'), `alcance del directorio en ${url}`);
    assert(!/comprobados a diario/.test(html), `promesa de fechas confirmadas ${url}`);
    assert(html.includes('horario habitual'), url);
    const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert(schemas.length >= 3, url);
    if (level === 3) {
      const store = schemas.find((s) => s['@type'] === 'GroceryStore');
      assert(store, url);
      assert.equal(store.openingHoursSpecification, undefined);
      assert(store.geo.latitude && store.geo.longitude);
      if (route.props.shop.phone) assert.equal(store.telephone, `+34${route.props.shop.phone}`);
      else assert.equal(store.telephone, undefined);
    }
    for (const [, href] of html.matchAll(/href="(\/supermercados\/condis\/tiendas\/[^"#]*)"/g)) assert(urls.has(href), `enlace roto: ${href}`);
    const target = resolve(output, `.${url}`);
    await mkdir(target, { recursive: true });
    await writeFile(resolve(target, 'index.html'), html.replace('</head>', '<link rel="stylesheet" href="/styles.css"></head>').replace('</body>', '<script src="/browser.js"></script></body>'));
    count++;
  }
}
assert.equal(count, urls.size);
console.log(`Condis: ${count} páginas renderizadas (${directory.stores.length} fichas, ${directory.cities.length} municipios, 5 provincias y directorio). Canonical, enlaces internos, JSON-LD y horarios habituales, alcance, teléfonos y coordenadas OK.`);
