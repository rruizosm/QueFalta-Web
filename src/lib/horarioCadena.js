// Horario de una cadena en conjunto (/supermercados/<cadena>/horario/) y la
// comparación de una tienda con las demás de su provincia (ficha de tienda).
// Todo sale de los horarios publicados (lib/tiendas.js): nada se deduce.
import { cerca, horarioHabitual } from './tiendas.js';

export const horarioPath = (chain) => `/supermercados/${chain.id}/horario/`;

/** Cadenas con horario por tienda: las que no publican horario, o solo un texto, quedan fuera. */
export const tieneHorario = (chain) => !chain.noHours && !chain.partialHours;

/** Cadenas cuyo calendario es fecha a fecha (no un horario habitual proyectado). */
export const calendarioReal = (chain) => tieneHorario(chain) && !chain.weeklyOnly;

const clave = (u) => JSON.stringify(u);

/** Las franjas habituales más repetidas: [{ horario: [abre, cierra, abre2, cierra2], tiendas }]. */
export function franjasFrecuentes(stores, max = 5) {
  const counts = new Map();
  let total = 0;
  for (const s of stores) {
    const u = horarioHabitual(s);
    if (!u) continue;
    total += 1;
    const k = clave(u);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, max).map(([k, n]) => ({ horario: JSON.parse(k), tiendas: n }));
  return { top, total };
}

const min = (t) => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null);
/** Última hora de cierre del día (con horario partido, la del segundo tramo). */
const cierre = (u) => min(u[3] ?? u[1]);

/**
 * Cómo es el horario habitual de la tienda frente a las de su cadena en la provincia.
 * → null si no hay con qué comparar (menos de 3 tiendas con horario).
 */
export function comparaProvincia(store) {
  const own = horarioHabitual(store);
  if (!own) return null;
  const others = store.province.stores.filter((s) => s !== store).map(horarioHabitual).filter(Boolean);
  if (others.length < 2) return null;
  const total = others.length + 1;
  const igual = others.filter((u) => clave(u) === clave(own)).length + 1;
  const abre = min(own[0]);
  const cierra = cierre(own);
  return {
    horario: own,
    total,
    igual,
    abrenAntes: others.filter((u) => min(u[0]) < abre).length,
    abrenDespues: others.filter((u) => min(u[0]) > abre).length,
    cierranDespues: others.filter((u) => cierre(u) > cierra).length,
    cierranAntes: others.filter((u) => cierre(u) < cierra).length,
  };
}

/**
 * Tiendas de cualquier cadena con calendario real a menos de `max` km que
 * tienen publicada la apertura en `date`, de la más cercana a la más lejana.
 */
export function abiertasCerca(store, data, date, max = 5, limit = 4) {
  const pool = [data, ...data.others]
    .filter((d) => calendarioReal(d.chain))
    .flatMap((d) => d.stores);
  return cerca(store, pool, max, 60)
    .map((s) => ({ ...s, day: s.hours.find((d) => d[0] === date) ?? null }))
    .filter((s) => s.day?.[1] === 'o' && s.day[2])
    .slice(0, limit);
}
