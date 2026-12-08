// «¿Qué supermercados abren el …?» — páginas de festivos y vísperas.
//
// Salen del mismo directorio de tiendas (stores + store_hours) que las fichas:
// una tienda solo cuenta como «abre» o «cierra» si la cadena lo ha publicado
// para ESA fecha. El horario habitual o semanal no confirma un festivo, y nada
// se deduce de años anteriores. Lo que no está publicado sale como «sin
// confirmar» o «aún no publicado».

import { esEspecial, hora } from './tiendasFormato.js';
import { REGION_NAMES } from '../data/comparadorZonas.js';

/**
 * kind: 'festivo' (cierre habitual, la apertura debe estar publicada) o
 * 'vispera' (abre; lo que interesa es si hay horario especial).
 * regions: comunidades donde es festivo (null = nacional).
 */
export const FESTIVOS = [
  { id: '8-dic', month: 12, day: 8, kind: 'festivo', regions: null,
    es: { slug: '8-de-diciembre', name: '8 de diciembre', what: 'la Inmaculada Concepción, festivo nacional' },
    ca: { slug: '8-de-desembre', name: '8 de desembre', what: 'la Puríssima, festiu a tot l’Estat' } },
  { id: '24-dic', month: 12, day: 24, kind: 'vispera', regions: null,
    es: { slug: 'nochebuena', name: 'Nochebuena', what: 'Nochebuena, víspera de Navidad' },
    ca: { slug: 'nit-de-nadal', name: 'la Nit de Nadal', what: 'la vigília de Nadal' } },
  { id: '25-dic', month: 12, day: 25, kind: 'festivo', regions: null,
    es: { slug: 'navidad', name: 'Navidad', what: 'Navidad, festivo nacional' },
    ca: { slug: 'nadal', name: 'Nadal', what: 'Nadal, festiu a tot l’Estat' } },
  { id: '26-dic', month: 12, day: 26, kind: 'festivo', regions: ['ES-CT', 'ES-IB'],
    es: { slug: 'sant-esteve', name: 'Sant Esteve', what: 'Sant Esteve, festivo en Cataluña y Baleares' },
    ca: { slug: 'sant-esteve', name: 'Sant Esteve', what: 'Sant Esteve, festiu a Catalunya i les Illes Balears' } },
  { id: '31-dic', month: 12, day: 31, kind: 'vispera', regions: null,
    es: { slug: 'nochevieja', name: 'Nochevieja', what: 'Nochevieja, víspera de Año Nuevo' },
    ca: { slug: 'nit-de-cap-d-any', name: 'la Nit de Cap d’Any', what: 'la vigília de Cap d’Any' } },
  { id: '1-ene', month: 1, day: 1, kind: 'festivo', regions: null,
    es: { slug: 'ano-nuevo', name: 'Año Nuevo', what: 'Año Nuevo, festivo nacional' },
    ca: { slug: 'cap-d-any', name: 'Cap d’Any', what: 'Cap d’Any, festiu a tot l’Estat' } },
  { id: '6-ene', month: 1, day: 6, kind: 'festivo', regions: null,
    es: { slug: 'reyes', name: 'Reyes', what: 'Reyes (Epifanía), festivo nacional' },
    ca: { slug: 'reis', name: 'Reis', what: 'Reis (Epifania), festiu a tot l’Estat' } },
];

/** La próxima fecha del festivo a partir de hoy (hoy incluido). */
export function fechaFestivo(festivo, today) {
  const year = Number(today.slice(0, 4));
  const iso = (y) => `${y}-${String(festivo.month).padStart(2, '0')}-${String(festivo.day).padStart(2, '0')}`;
  return iso(year) >= today ? iso(year) : iso(year + 1);
}

/** ¿Es festivo en la comunidad de esta tienda? */
const aplica = (festivo, store) => !festivo.regions || festivo.regions.includes(store.province.region);

/**
 * Lo que sabemos de una tienda ese día:
 * open · closed · special (víspera con horario especial) · usual (víspera con
 * horario habitual) · unknown (hay fila, pero no confirma nada) · temp · null (sin fila).
 */
export function estadoTienda(chain, store, day, festivo) {
  if (!day) return null;
  const [, estado, , , codigo] = day;
  if (codigo === 'T' || codigo === 'N' || estado === 'r') return 'temp';
  const especial = esEspecial(day);
  if (estado === 'c') {
    if (codigo === 'WEEKLY') return 'unknown';
    // Las cadenas «semanales» solo confirman cierres con fecha propia.
    if (chain.weeklyOnly && !especial && codigo !== 'PUBLISHED' && !chain.datedExceptions) return 'unknown';
    return 'closed';
  }
  if (festivo.kind === 'vispera') return especial ? 'special' : 'usual';
  if (especial) return 'open';
  // Abierta sin código: el día corriente. Donde es festivo no lo confirma;
  // fuera de la comunidad del festivo es un día laborable más.
  if (aplica(festivo, store)) return 'unknown';
  return codigo === 'WEEKLY' || chain.weeklyOnly ? 'unknown' : 'open';
}

const franjaCorta = (day) => [[day[2], day[3]], [day[5], day[6]]]
  .filter(([a]) => a).map(([a, c]) => `${hora(a)}–${hora(c)}`).join(' y ');

function moda(values) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  const [top, n] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  return top ? { value: top, count: n } : null;
}

/**
 * Resumen de un festivo con todos los directorios cargados.
 * Solo cuentan las tiendas donde el festivo aplica (Sant Esteve: Cataluña y Baleares).
 */
export function resumenFestivo(directories, festivo, today) {
  const date = fechaFestivo(festivo, today);
  const chains = [];
  const regions = new Map();
  for (const dir of directories) {
    const { chain } = dir;
    // Sin horarios en su localizador: no se puede decir nada de ningún día.
    if (chain.noHours) continue;
    const stores = dir.stores.filter((s) => aplica(festivo, s) && s.status !== 'new_opening');
    if (!stores.length) continue;
    const c = { chain, stores: stores.length, open: 0, closed: 0, special: 0, usual: 0, unknown: 0, temp: 0, none: 0, hours: [], checked: dir.checked };
    for (const store of stores) {
      const day = store.hours.find((d) => d[0] === date) ?? null;
      const state = estadoTienda(chain, store, day, festivo);
      if (state === null) c.none += 1; else c[state] += 1;
      if ((state === 'open' || state === 'special') && day[2]) c.hours.push(franjaCorta(day));
      if (state === 'temp') continue;
      const r = store.province.region;
      if (!regions.has(r)) regions.set(r, { id: r, name: REGION_NAMES[r] ?? r, open: 0, closed: 0, other: 0 });
      const reg = regions.get(r);
      if (state === 'open' || state === 'special') reg.open += 1;
      else if (state === 'closed') reg.closed += 1;
      else reg.other += 1;
    }
    c.active = c.stores - c.temp;
    c.confirmed = festivo.kind === 'vispera' ? c.special + c.closed : c.open + c.closed;
    c.topHours = moda(c.hours);
    c.verdict = veredicto(c, festivo);
    chains.push(c);
  }
  chains.sort((a, b) => b.active - a.active);
  const published = chains.filter((c) => c.verdict !== 'none');
  return {
    festivo, date, today, chains, published,
    pending: chains.filter((c) => c.verdict === 'none'),
    regions: [...regions.values()].filter((r) => r.open + r.closed > 0).sort((a, b) => a.name.localeCompare(b.name, 'es')),
    totals: {
      stores: chains.reduce((n, c) => n + c.active, 0),
      open: chains.reduce((n, c) => n + c.open + c.special, 0),
      closed: chains.reduce((n, c) => n + c.closed, 0),
    },
  };
}

/** open-all · open-most · mixed · partial · closed-most · closed-all · special · none */
function veredicto(c, festivo) {
  if (festivo.kind === 'vispera') {
    if (c.special === 0 && c.closed === 0) return 'none';
    return c.closed > c.special ? 'closed-most' : 'special';
  }
  if (c.confirmed === 0) return 'none';
  // Solo una parte de las tiendas tiene la fecha publicada: no hay regla de cadena.
  if (c.confirmed / c.active < 0.6) return 'partial';
  const shareOpen = c.open / c.active;
  const shareClosed = c.closed / c.active;
  if (shareClosed >= 0.95) return 'closed-all';
  if (shareOpen >= 0.95) return 'open-all';
  if (shareClosed >= 0.6) return 'closed-most';
  if (shareOpen >= 0.6) return 'open-most';
  return 'mixed';
}

export const nf = (n, lang = 'es') => n.toLocaleString(lang === 'ca' ? 'ca-ES' : 'es-ES');
