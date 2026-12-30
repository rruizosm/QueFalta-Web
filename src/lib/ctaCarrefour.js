// Qué se dice junto a «Comprar esta lista en Carrefour». El botón sale siempre
// (decisión de Rubén, 30-12-2026), también si Carrefour es más caro: por eso el
// texto da la diferencia real. No cambia ningún precio, ni el orden de las
// cadenas, ni quién gana: lee las mismas cifras que ya se enseñan.

/** Parte mínima de la lista que tiene que vender una cadena para compararla. */
export const COBERTURA = 0.8;
/** «Compensa» en el artículo de Carrefour (cestaCarrefour.js): como mucho un 5 % más caro. */
export const MARGEN = 0.05;

/** Lo que cuesta un producto de la lista en una cadena; null si no lo tiene. */
function coste({ item, entry }, store) {
  if (!entry?.own) return null;
  const c = item.store === store ? entry.own.price : entry.matches?.[store]?.cost;
  return Number.isFinite(c) ? c * item.qty : null;
}

/**
 * `rows`: [{ item, entry }] de listaPrecios.js. `stores`: claves con las que se
 * compara la lista. Devuelve null (no se puede comparar: cargando, faltan
 * precios o Carrefour vende poco de la lista) o
 * { gana, rival, extra, found, total }: `extra` son los euros de más frente a
 * `rival`, contando solo los productos que venden las dos cadenas.
 */
export function carrefourEnCesta(rows, stores) {
  if (!rows.length || rows.some((r) => !r.entry || r.entry.failed)) return null; // faltan precios
  const live = rows.filter((r) => r.entry.own);
  const min = Math.max(1, Math.ceil(live.length * COBERTURA));
  const mios = live.map((r) => coste(r, 'carrefour'));
  const found = mios.filter((c) => c != null).length;
  if (!live.length || found < min) return null;

  // Rivales: las cadenas del panel y, si toda la lista es de una sola, también esa.
  const propias = new Set(live.map((r) => r.item.store));
  const rivales = new Set([...stores, ...(propias.size === 1 ? propias : [])]);
  rivales.delete('carrefour');

  let peor = null;
  let comparadas = 0;
  for (const rival of rivales) {
    // Si esa cadena no respondió, no se puede decir quién es más barato.
    if (live.some((r) => r.item.store !== rival && !(rival in (r.entry.matches ?? {})))) return null;
    let a = 0;
    let b = 0;
    let n = 0;
    live.forEach((r, i) => {
      const c = coste(r, rival);
      if (c == null || mios[i] == null) return;
      a += mios[i];
      b += c;
      n += 1;
    });
    if (n < min) continue; // vende muy poco de la lista: no es comparable
    comparadas += 1;
    const pct = (a - b) / b;
    if (!peor || pct > peor.pct) peor = { rival, extra: a - b, pct };
  }
  if (!comparadas) return null;
  const gana = peor.extra < 0.005;
  return { gana, rival: gana ? null : peor.rival, extra: gana ? 0 : peor.extra, found, total: live.length };
}
