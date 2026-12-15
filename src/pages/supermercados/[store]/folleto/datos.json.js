// Folletos vigentes de una cadena con la dirección de cada página (en el servidor
// de la cadena). Lo pide el visor al abrirse, en castellano y en catalán.
import { FLYER_STORES, canView, flyerText, loadFlyers } from '../../../../lib/folletos.js';
import { catalogSlug } from '../../../../lib/rutas.js';

export function getStaticPaths() {
  return Object.keys(FLYER_STORES).map((key) => ({ params: { store: catalogSlug(key) }, props: { key } }));
}

export async function GET({ props }) {
  const flyers = (await loadFlyers(props.key)).map((f) => ({
    id: f.id, to: f.to, zone: f.zone, url: f.url, viewable: canView(f), embed: f.embed, pages: f.pages,
    text: { es: flyerText(f, 'es'), ca: flyerText(f, 'ca') },
  }));
  return new Response(JSON.stringify({ flyers }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
