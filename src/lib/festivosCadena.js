// «¿Abre <cadena> en festivos?» — /supermercados/<cadena>/festivos/.
//
// Misma regla que las páginas por fecha (lib/festivos.js): una tienda solo
// cuenta como abierta o cerrada si la cadena lo ha publicado para ESA fecha.
// Aquí se mira una sola cadena en todos los festivos y vísperas, y por provincia.

import { FESTIVOS, estadoTienda, fechaFestivo, resumenFestivo } from './festivos.js';
import { fechaCorta, lista } from './tiendasFormato.js';

/** URL de la página de una cadena. */
export const festivosPath = (chain) => `/supermercados/${chain.id}/festivos/`;

/** URL de la página de un festivo con todas las cadenas. */
export const festivoPath = (festivo) => `/supermercados/abiertos/${festivo.es.slug}/`;

/** Cadenas con página: las que publican horarios en su localizador. */
export const tieneFestivos = (chain) => !chain.noHours;

const nf = (n) => n.toLocaleString('es-ES');

/** Solo los festivos de los próximos meses: los del año que viene aún no tienen nada publicado. */
const HORIZONTE_DIAS = 120;

/** «el 8 de diciembre» / «en Navidad». */
export const enEl = (festivo) => (/^\d/.test(festivo.es.name) ? `el ${festivo.es.name}` : `en ${festivo.es.name}`);

/**
 * Lo que ha publicado la cadena en cada festivo y víspera, del más próximo al
 * más lejano. Los festivos autonómicos sin tiendas en su comunidad no salen.
 */
export function festivosDeCadena(dir, today) {
  const limit = new Date(Date.parse(`${today}T12:00:00Z`) + HORIZONTE_DIAS * 86_400_000).toISOString().slice(0, 10);
  const rows = FESTIVOS
    .filter((festivo) => fechaFestivo(festivo, today) <= limit)
    .map((festivo) => {
      const resumen = resumenFestivo([dir], festivo, today);
      const c = resumen.chains[0];
      return c ? { festivo, date: resumen.date, c } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const row of rows) row.provinces = porProvincia(dir, row);
  return rows;
}

/** Abiertas y cerradas por provincia ese día (solo las tiendas donde el festivo aplica). */
function porProvincia(dir, { festivo, date }) {
  return dir.provinces.map((province) => {
    let open = 0;
    let closed = 0;
    let total = 0;
    for (const store of province.stores) {
      if (festivo.regions && !festivo.regions.includes(store.province.region)) continue;
      if (store.status === 'new_opening') continue;
      const state = estadoTienda(dir.chain, store, store.hours.find((d) => d[0] === date) ?? null, festivo);
      if (state === 'temp') continue;
      total += 1;
      if (state === 'open' || state === 'special') open += 1;
      else if (state === 'closed') closed += 1;
    }
    return { province, open, closed, total };
  }).filter((p) => p.total > 0);
}

/** ¿Ha publicado algo la cadena para ese día? */
export const publicado = (row) => row.c.verdict !== 'none';

/** Lo que hace la cadena ese día, en una frase corta («Abre la mayoría (1.119 de 1.305)»). */
export function queHace(row) {
  const { c, festivo } = row;
  const { open, closed, special, active } = c;
  const horas = c.topHours ? ` · lo más habitual, ${c.topHours.value}` : '';
  switch (c.verdict) {
    case 'closed-all': return 'Cierra';
    case 'closed-most': return `Cierra la mayoría (${nf(closed)} de ${nf(active)})`;
    case 'open-all': return `Abre${horas}`;
    case 'open-most': return `Abre la mayoría (${nf(open)} de ${nf(active)})${horas}`;
    case 'partial': return `Solo publicado para ${nf(c.confirmed)} de ${nf(active)} tiendas: abren ${nf(open)} y cierran ${nf(closed)}`;
    case 'mixed': return `Abren ${nf(open)} y cierran ${nf(closed)} de ${nf(active)}`;
    case 'special': return `Horario especial en ${nf(special)} de ${nf(active)}${horas}`;
    default:
      if (festivo.kind === 'vispera') return 'Sin horario especial publicado';
      if (c.chain.sinFestivos) return 'No publica el horario de los festivos';
      return 'Aún no lo ha publicado';
  }
}

/** Predicado para frases: «abren 1.119 de sus 1.305 tiendas», «cierra todas sus tiendas»… */
function predicado(row) {
  const { c } = row;
  const { open, closed, special, active } = c;
  switch (c.verdict) {
    case 'closed-all': return closed === active ? 'cierra todas sus tiendas' : `cierran ${nf(closed)} de sus ${nf(active)} tiendas`;
    case 'closed-most': return `cierran ${nf(closed)} de sus ${nf(active)} tiendas`;
    case 'open-all': return open === active ? `abren todas sus tiendas${c.topHours ? ` (lo más habitual, ${c.topHours.value})` : ''}` : `abren ${nf(open)} de sus ${nf(active)} tiendas${c.topHours ? ` (lo más habitual, ${c.topHours.value})` : ''}`;
    case 'open-most':
    case 'mixed': return `abren ${nf(open)} de sus ${nf(active)} tiendas y cierran ${nf(closed)}`;
    case 'partial': return `solo hay dato de ${nf(c.confirmed)} de sus ${nf(active)} tiendas (${[open && `abren ${nf(open)}`, closed && `cierran ${nf(closed)}`].filter(Boolean).join(' y ')})`;
    case 'special': return `${nf(special)} de sus ${nf(active)} tiendas tienen horario especial${c.topHours ? ` (lo más habitual, ${c.topHours.value})` : ''}`;
    default: return null;
  }
}

/** Respuesta directa del principio de la página. */
export function respuesta(name, rows, today) {
  const festivos = rows.filter((r) => r.festivo.kind === 'festivo');
  const hechos = rows.filter(publicado).map((r) => `${enEl(r.festivo)} ${predicado(r)}`);
  const pendientes = festivos.filter((r) => !publicado(r) && !r.c.chain.sinFestivos).map((r) => r.festivo.es.name);
  const comprobado = `Comprobado el ${fechaCorta(today)} en su localizador oficial.`;
  if (!hechos.length) {
    if (rows[0]?.c.chain.sinFestivos) return `${name} no publica en su localizador el horario de sus tiendas en festivos, así que no podemos confirmar si abren. Consulta con tu tienda antes de ir. ${comprobado}`;
    return `${name} todavía no ha publicado qué hacen sus tiendas en los próximos festivos (${lista(festivos.map((r) => r.festivo.es.name))}). No lo deducimos de años anteriores: lo comprobamos a diario. ${comprobado}`;
  }
  return `Según lo que ha publicado ${name}, ${hechos.join('; ')}.${pendientes.length ? ` Para ${lista(pendientes)} aún no hay horario publicado.` : ''} ${comprobado}`;
}

/** Festivos (no vísperas) con datos, para el título: «8 de diciembre, Navidad y Año Nuevo». */
export function festivosTitulo(rows) {
  return lista(rows.filter((r) => r.festivo.kind === 'festivo' && !r.festivo.regions).slice(0, 3).map((r) => r.festivo.es.name));
}

/** «el 8 de diciembre abren 1.153 de 1.597 tiendas Carrefour» (festivos con regla de cadena). */
export function resumenCorto(name, row) {
  const { c } = row;
  const cierra = c.verdict === 'closed-all' || c.verdict === 'closed-most';
  return `${enEl(row.festivo)} ${cierra ? `cierran ${nf(c.closed)}` : `abren ${nf(c.open)}`} de ${nf(c.active)} tiendas ${name}`;
}

export { fechaFestivo };
