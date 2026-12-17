// Worker de Cloudflare en la ruta quefalta.es/producto/*: convierte las páginas
// puente de las fichas antiguas (/producto/<súper>/<id>/, ver
// src/pages/producto/[store]/[id].astro) en redirecciones 301 de verdad.
//
// Por qué: la página puente (meta refresh 0 + canónica) no bastó. En GSC
// (09–15 dic 2026) 4.150 de esas URLs seguían indexadas, con 46.700
// impresiones y el título «Esta ficha se ha movido».
//
// Cómo: se pide la página al origen (Amplify) y, si es una página puente, se
// devuelve un 301 a su destino. No hace falta ninguna tabla: el destino lo
// escribe cada compilación. Lo demás (la ficha base /producto/?p=…, ficheros,
// 404) pasa tal cual.
const ANTIGUA = /^\/producto\/[^/]+\/[^/]+\/$/;
const REFRESH = /<meta http-equiv="refresh" content="0; url=([^"]+)"/;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    // En local (wrangler dev) se pregunta a la web real.
    const origin = url.hostname.endsWith('quefalta.es') ? request : new Request(new URL(url.pathname + url.search, 'https://quefalta.es'), request);
    const antigua = ANTIGUA.test(url.pathname);
    // Un HEAD no trae cuerpo y sin cuerpo no se ve el destino: se pide con GET.
    const head = antigua && request.method === 'HEAD';
    const response = await fetch(head ? new Request(origin, { method: 'GET' }) : origin, { redirect: 'manual' });
    if (!antigua || response.status !== 200) return response;
    const html = await response.text();
    const target = html.match(REFRESH)?.[1];
    if (!target?.startsWith('/')) {
      return new Response(head ? null : html, { status: response.status, headers: response.headers });
    }
    return new Response(null, {
      status: 301,
      headers: { Location: new URL(target, 'https://quefalta.es').href, 'Cache-Control': 'public, max-age=86400' },
    });
  },
};
