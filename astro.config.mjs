// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { STORES } from './src/data/comparadorZonas.js';
import { validarEnlaces } from './src/data/afiliados.js';

// Un enlace de afiliado mal pegado para aquí el build: se queda la web anterior.
validarEnlaces();

// Sitemap de imágenes: cada ficha generada declara su foto, la misma URL que
// lleva el schema Product (ver pages/supermercados/[store]/p/[slug].astro). Se lee del
// HTML ya compilado: el sitemap se escribe al final de la compilación.
// QF_OUT_DIR: compilar en otra carpeta sin pisar la de un `astro dev` en marcha.
const DIST = new URL(`./${process.env.QF_OUT_DIR ?? 'dist'}/`, import.meta.url);
const LD_JSON = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
const NOINDEX = /<meta[^>]*name="robots"[^>]*content="[^"]*noindex/;
// <lastmod>: la fecha de los datos que declara la propia página en su JSON-LD
// (dateModified de fichas, catálogo, ofertas, /precios/, folletos…). Las páginas
// que no la declaran (tiendas, home…) van sin <lastmod>: mejor sin fecha que con
// una falsa. Bing la usa para decidir qué volver a rastrear; Google apenas.
const MODIFIED = /"dateModified":"(\d{4}-\d{2}-\d{2})/;

async function readPage(pageUrl) {
  const path = new URL(pageUrl).pathname;
  try {
    return await readFile(fileURLToPath(new URL(`.${decodeURI(path)}index.html`, DIST)), 'utf8');
  } catch {
    return '';
  }
}

function productImage(pageUrl, html) {
  if (!/^(\/ca)?\/supermerca(dos|ts)\/[^/]+\/p\/[^/]+\/$/.test(new URL(pageUrl).pathname)) return null;
  try {
    for (const [, json] of html.matchAll(LD_JSON)) {
      const data = JSON.parse(json);
      // La ficha anida el Product dentro de ItemPage.mainEntity (lib/fichaSeo.js).
      const product = data['@type'] === 'Product' ? data : data.mainEntity;
      if (product?.['@type'] === 'Product' && typeof product.image === 'string') return product.image;
    }
  } catch { /* JSON-LD ilegible: sin imagen */ }
  return null;
}

// Fichas de producto agrupadas por cadena: sitemap-fichas-<súper>-0.xml
// (/supermercados/<cadena>/p/<slug>/; Bonpreu i Esclat va en «bonpreu»).
const FICHA_CHUNKS = Object.fromEntries(STORES.map(({ key }) => [
  `fichas-${key}`,
  (item) => (new URL(item.url).pathname.startsWith(`/supermercados/${key === 'esclat' ? 'bonpreu' : key}/p/`) ? item : undefined),
]));
// Fichas en catalán (/ca/supermercats/<cadena>/p/<slug>/), todas juntas.
FICHA_CHUNKS['fichas-ca'] = (item) => (/^\/ca\/supermercats\/[^/]+\/p\//.test(new URL(item.url).pathname) ? item : undefined);

// Sitio estático (output por defecto). El despliegue es en AWS Amplify.
// La ruta /join/:id se sirve con un rewrite (200) configurado en la consola
// de Amplify; el Content-Type del AASA lo fija customHttp.yml.
// La home (/) es el comparador y /como-funciona/ la presentación de la app, ambas
// con islas React. /precios/ se genera con datos de Supabase al compilar.
export default defineConfig({
  site: 'https://quefalta.es',
  // Coincide con las URLs de directorio que Amplify ya sirve y redirige.
  trailingSlash: 'always',
  // `astro dev` solo ignora dist/. Las demás compilaciones (dist-*) y outputs/
  // suman cientos de miles de ficheros: vigilarlos bloquea el servidor y sale
  // «transport invoke timed out after 60000ms».
  vite: { server: { watch: { ignored: ['**/dist-*/**', '**/outputs/**'] } } },
  integrations: [
    react(),
    mdx(),
    // Las páginas-puente y la de error 404 no se indexan (van con noindex),
    // así que tampoco entran en el sitemap.
    // Nada de /producto/ ni /ca/producte/: la página base que pinta en el
    // navegador las fichas sin página propia, y las direcciones antiguas de las
    // fichas (/producto/<súper>/<id>/), que solo redirigen a las nuevas.
    sitemap({
      filter: (page) => !page.includes('/comparar-cesta') && !page.includes('/comparar-cistella') && !page.includes('/join') && !page.includes('/inicio') && !page.includes('/404')
        && !page.includes('/producto/') && !page.includes('/ca/producte/'),
      // Además, fuera toda página que salga con noindex. Algunas dependen de los
      // datos de la semana (ofertas o bajadas con pocos productos, ver
      // OfertasPage/BajadasPage) y no se pueden filtrar por la URL: devolver
      // undefined descarta la entrada.
      serialize: async (item) => {
        const html = await readPage(item.url);
        if (NOINDEX.test(html)) return undefined;
        const image = productImage(item.url, html);
        const modified = html.match(MODIFIED)?.[1];
        return {
          ...item,
          ...(image ? { img: [{ url: image }] } : {}),
          ...(modified ? { lastmod: modified } : {}),
        };
      },
      // Un sitemap por tipo: las fichas, uno por cadena (Search Console da la
      // cobertura de cada fichero); el resto de páginas, en sitemap-pages-0.xml.
      chunks: FICHA_CHUNKS,
    }),
  ],
});
