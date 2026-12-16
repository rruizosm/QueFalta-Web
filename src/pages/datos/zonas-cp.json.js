// Súpers con tienda cerca de cada código postal (JSON). Lo pide la ficha de
// producto para «Compara en tu zona» (lib/zonasCp.js). Se genera al compilar
// desde el directorio de tiendas; sin datos, la compilación falla a propósito.
import { restAll } from '../../lib/comparadorApi.js';
import { buildZonasCp } from '../../lib/zonasCp.js';

export async function GET() {
  const rows = await restAll('stores?select=chain,postal_code,latitude,longitude&country=eq.ES&published=eq.true&order=chain,external_id');
  const data = buildZonasCp(rows);
  if (Object.keys(data.cp).length < 1000) throw new Error(`zonas-cp: solo ${Object.keys(data.cp).length} códigos postales`);
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
