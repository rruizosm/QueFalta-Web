// @ts-check
// Mini-web de /noticias/: se compila sola (unos minutos, no los 15 del build
// completo) y la sirve un Worker de Cloudflare en quefalta.es/noticias/*. Todo
// lo demás sigue en Amplify. Ver docs/NOTICIAS-SIN-BUILD.md.
//
// Las páginas son las mismas de src/pages/noticias/: src-noticias/pages/ solo
// tiene envoltorios que las importan, así no hay nada duplicado. Se compila con
// `npm run noticias:build` (scripts/build-noticias.mjs), no con astro build a secas.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://quefalta.es',
  trailingSlash: 'always',
  srcDir: './src-noticias',
  outDir: './dist-noticias',
  // public/ es de la web principal (Amplify). Las imágenes de public/noticias/
  // las copia scripts/build-noticias.mjs; el resto (/fonts, logos) lo sigue
  // sirviendo Amplify, fuera de la ruta del Worker.
  publicDir: './src-noticias/public',
  cacheDir: './node_modules/.astro-noticias',
  build: {
    // CSS y JS bajo /noticias/: la ruta del Worker solo cubre /noticias*.
    assets: 'noticias/_astro',
  },
  vite: { server: { watch: { ignored: ['**/dist-*/**', '**/outputs/**'] } } },
  integrations: [react(), mdx()],
});
