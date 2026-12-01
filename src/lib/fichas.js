// Qué productos tienen ficha propia generada al compilar, y su URL con nombre
// (/supermercados/<cadena>/p/<slug>/). El slug sale de la tabla web_slugs de
// Supabase (ver lib/productoSeo.js → loadGeneratedIds y docs/sql/web_slugs.sql).
//
// Los enlaces a una ficha deben ir a su dirección limpia cuando existe: es la
// que se indexa, y Google solo reparte autoridad por enlaces que ve en el HTML.
// La base /producto/?p=… (noindex) queda solo para los productos sin ficha.
//
// Dos fuentes, el mismo registro:
//  · al compilar, cada página pasa a su isla las fichas que pinta (`generated`,
//    triples [súper, id, slug]); la isla las marca ANTES de pintar, así el HTML
//    ya sale con las direcciones limpias y la hidratación coincide.
//  · en el navegador, el listado completo de cada cadena se pide una vez a
//    /datos/fichas/<súper>.json ({ id: slug }), para lo que se carga después
//    (catálogo, búsquedas, comparador).

import { useEffect, useState } from 'react';

const known = new Map(); // súper → Map(id → slug)
// Fichas solo en castellano (catálogo completo, ver loadFullCatalogPages): «súper:id».
const esOnly = new Set();
const requests = new Map(); // súper → Promise
const listeners = new Set();

/** URL del listado de fichas de una cadena. */
export const fichasDataPath = (store) => `/datos/fichas/${store}.json`;

/**
 * Marca fichas generadas: [súper, id, slug, soloCastellano?] u objetos
 * { store, id, slug, esOnly }.
 */
export function markGenerated(list) {
  if (!list) return;
  for (const item of list) {
    const [store, id, slug, only] = Array.isArray(item) ? item : [item.store, item.id, item.slug, item.esOnly];
    if (!store || id == null || !slug) continue;
    if (!known.has(store)) known.set(store, new Map());
    known.get(store).set(String(id), slug);
    if (only) esOnly.add(`${store}:${id}`);
  }
}

/** ¿La ficha generada tiene también versión en catalán? */
export const hasCatalanFicha = (store, id) => !esOnly.has(`${store}:${id}`);

/** Slug de la ficha (o null si no tiene ficha propia, o aún no se sabe). */
export const fichaSlug = (store, id) => known.get(store)?.get(String(id)) ?? null;

/** ¿Tiene ficha propia? Solo cuenta lo ya marcado o descargado. */
export const isGenerated = (store, id) => fichaSlug(store, id) != null;

/** [súper, id, slug, soloCastellano] de los productos con ficha, para pasarlos a una isla. */
export const generatedKeys = (items) => items
  .filter((p) => p && isGenerated(p.store, p.id))
  .map((p) => [p.store, String(p.id), fichaSlug(p.store, p.id), !hasCatalanFicha(p.store, p.id)]);

/** Descarga (una vez) el listado completo de una cadena. Solo en el navegador. */
export function loadGenerated(store) {
  if (typeof window === 'undefined' || !store) return Promise.resolve();
  if (!requests.has(store)) {
    // En `astro dev`, trailingSlash: 'always' (astro.config.mjs) da 404 al
    // endpoint sin barra final; compilado es un fichero y va sin ella.
    const url = import.meta.env?.DEV ? `${fichasDataPath(store)}/` : fichasDataPath(store);
    requests.set(store, fetch(url)
      .then((res) => (res.ok ? res.json() : {}))
      .then((map) => {
        // { id: slug }, o { id: [slug, 'es'] } si la ficha solo existe en castellano.
        markGenerated(Object.entries(map ?? {}).map(([id, v]) => (Array.isArray(v) ? [store, id, v[0], true] : [store, id, v])));
        for (const fn of listeners) fn();
      })
      .catch(() => { requests.delete(store); }));
  }
  return requests.get(store);
}

/**
 * En una isla: pide los listados de esas cadenas y vuelve a pintar cuando llegan.
 * Devuelve un contador que cambia con cada listado nuevo.
 */
export function useGeneratedIds(stores) {
  const [version, setVersion] = useState(0);
  const wanted = [...new Set((stores ?? []).filter(Boolean))].sort().join(',');
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    listeners.add(bump);
    for (const store of wanted.split(',').filter(Boolean)) loadGenerated(store);
    return () => { listeners.delete(bump); };
  }, [wanted]);
  return version;
}
