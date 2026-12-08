// Compila la mini-web de /noticias/ en dist-noticias/ (ver astro.noticias.config.mjs
// y docs/NOTICIAS-SIN-BUILD.md):
//   1. astro build solo con las páginas de noticias;
//   2. copia las imágenes de public/noticias/;
//   3. escribe _headers (las cabeceras de customHttp.yml, que el Worker no recibe de Amplify);
//   4. escribe /noticias/sitemap-noticias.xml (lo anuncia robots.txt).
import { spawnSync } from 'node:child_process';
import { cp, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('..', import.meta.url);
const OUT = new URL('dist-noticias/', ROOT);
const SITE = 'https://quefalta.es';

await rm(OUT, { recursive: true, force: true });
const build = spawnSync('npx', ['astro', 'build', '--config', 'astro.noticias.config.mjs'], {
  cwd: ROOT, stdio: 'inherit', shell: true,
  // Enlaces a fichas: solo las publicadas (ver loadGeneratedIds en lib/productoSeo.js).
  env: { ...process.env, QF_FICHAS_URL: process.env.QF_FICHAS_URL ?? 'https://quefalta.es' },
});
if (build.status !== 0) process.exit(build.status ?? 1);

// Imágenes de los artículos: /noticias/img/... (no pisa ninguna página).
await cp(new URL('public/noticias/', ROOT), new URL('noticias/', OUT), { recursive: true, force: false });

await writeFile(new URL('_headers', OUT), `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), usb=(), serial=(), bluetooth=(), magnetometer=(), gyroscope=(), accelerometer=()
  Content-Security-Policy: frame-ancestors 'self'; object-src 'none'; base-uri 'self'; upgrade-insecure-requests

/noticias/_astro/*
  Cache-Control: public, max-age=31536000, immutable

/noticias/img/*
  Cache-Control: public, max-age=86400
`);

// Sitemap: toda página de /noticias/ que no lleve noindex.
const NOINDEX = /<meta[^>]*name="robots"[^>]*content="[^"]*noindex/;
const MODIFIED = /"dateModified":"(\d{4}-\d{2}-\d{2})/;
const urls = [];
async function walk(dir, path) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (e.name === '_astro' || e.name === 'img') continue;
      await walk(join(dir, e.name), `${path}${e.name}/`);
    } else if (e.name === 'index.html') {
      const html = await readFile(join(dir, e.name), 'utf8');
      if (NOINDEX.test(html)) continue;
      urls.push({ loc: `${SITE}${encodeURI(path)}`, lastmod: html.match(MODIFIED)?.[1] });
    }
  }
}
await walk(fileURLToPath(new URL('noticias/', OUT)), '/noticias/');
urls.sort((a, b) => a.loc.localeCompare(b.loc));
await writeFile(new URL('noticias/sitemap-noticias.xml', OUT), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
console.log(`\nMini-web de noticias lista en dist-noticias/ (${urls.length} páginas en el sitemap).`);
