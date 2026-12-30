// Worker de la mini-web de noticias (ver docs/NOTICIAS-SIN-BUILD.md).
//  1. /noticias/x (sin barra final) → 301 a /noticias/x/, como hace Amplify
//     (el html_handling de Cloudflare respondería con un 307 temporal).
//  2. URLs viejas de /noticias/economia-explicada/<id>/ que cambiaron de
//     categoría → 301 a la nueva; artículos retirados → 410 (worker-noticias/rutas.js).
//  3. Lo que existe en dist-noticias/ se sirve desde ahí.
//  4. Lo demás:
//     · en quefalta.es → se pide al origen (Amplify), como si el Worker no existiera;
//       si Amplify contesta con su «302 → /404.html», se devuelve un 404 de verdad
//       con esa página (solo bajo /noticias/, que es donde corre este Worker);
//     · en la vista previa (*.workers.dev o local) → se toma de la web real, así
//       cargan las fuentes, los logos y los enlaces al resto de la web.
import { MOVIDAS, RETIRADAS, SUSTITUIDAS } from './rutas.js';

const PROD = new Set(['quefalta.es', 'www.quefalta.es']);
const VIEJA = /^\/noticias\/economia-explicada\/([^/]+)\/$/;

/** La página de error de la web con el código indicado (404 o 410). */
async function paginaError(status) {
  const page = await fetch('https://quefalta.es/404.html', { redirect: 'follow' });
  const headers = new Headers(page.headers);
  headers.set('Cache-Control', 'public, max-age=0, s-maxage=3600');
  headers.set('Content-Type', 'text/html; charset=utf-8');
  return new Response(page.ok ? page.body : 'Página no encontrada', { status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const last = url.pathname.split('/').pop();
    if (last && !last.includes('.')) {
      return Response.redirect(`${url.origin}${url.pathname}/${url.search}`, 301);
    }

    const vieja = url.pathname.match(VIEJA)?.[1];
    if (vieja && MOVIDAS[vieja]) return Response.redirect(`${url.origin}${MOVIDAS[vieja]}${url.search}`, 301);
    if (vieja && RETIRADAS.has(vieja)) return paginaError(410);

    const sustituida = SUSTITUIDAS[url.pathname];
    if (sustituida) return Response.redirect(`${url.origin}${sustituida}${url.search}`, 301);

    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404) return asset;

    if (PROD.has(url.hostname)) {
      const origin = await fetch(request, { redirect: 'manual' });
      const location = origin.headers.get('location') ?? '';
      if (origin.status === 302 && /\/404\.html$/.test(location)) return paginaError(404);
      return origin;
    }
    return fetch(new URL(url.pathname + url.search, 'https://quefalta.es'), {
      method: request.method,
      headers: request.headers,
      redirect: 'manual',
    });
  },
};
