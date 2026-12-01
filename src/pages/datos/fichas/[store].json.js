// Fichas con página propia de una cadena: { id: slug } (JSON). Lo piden las
// islas (lib/fichas.js) para enlazar a /supermercados/<cadena>/p/<slug>/ en vez
// de a la página base /producto/?p=… (noindex).
import { STORES } from '../../../data/comparadorZonas.js';
import { loadGeneratedIds } from '../../../lib/productoSeo.js';
import { hasCatalanFicha } from '../../../lib/fichas.js';

export function getStaticPaths() {
  return STORES.map((s) => ({ params: { store: s.key } }));
}

export async function GET({ params }) {
  const slugs = (await loadGeneratedIds()).get(params.store) ?? new Map();
  // [slug, 'es']: ficha solo en castellano (sin versión /ca/).
  const map = Object.fromEntries([...slugs].map(([id, slug]) => [id, hasCatalanFicha(params.store, id) ? slug : [slug, 'es']]));
  return new Response(JSON.stringify(map), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
