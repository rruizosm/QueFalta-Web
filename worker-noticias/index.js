// Worker de la mini-web de noticias (ver docs/NOTICIAS-SIN-BUILD.md).
//  1. /noticias/x (sin barra final) → 301 a /noticias/x/, como hace Amplify
//     (el html_handling de Cloudflare respondería con un 307 temporal).
//  2. Lo que existe en dist-noticias/ se sirve desde ahí.
//  3. Lo demás:
//     · en quefalta.es → se pide al origen (Amplify), como si el Worker no existiera;
//     · en la vista previa (*.workers.dev o local) → se toma de la web real, así
//       cargan las fuentes, los logos y los enlaces al resto de la web.
const PROD = new Set(['quefalta.es', 'www.quefalta.es']);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const last = url.pathname.split('/').pop();
    if (last && !last.includes('.')) {
      return Response.redirect(`${url.origin}${url.pathname}/${url.search}`, 301);
    }

    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404) return asset;

    if (PROD.has(url.hostname)) return fetch(request);
    return fetch(new URL(url.pathname + url.search, 'https://quefalta.es'), {
      method: request.method,
      headers: request.headers,
      redirect: 'manual',
    });
  },
};
