// Horarios de festivos y vísperas que una cadena anuncia en su web o sala de
// prensa oficial, para toda la cadena (no tienda a tienda).
//
// Complementan el dato de cada tienda del localizador (store_hours). Varias
// cadenas solo publican el horario de los próximos 7 días, así que el de
// Nochebuena o Nochevieja llega tarde. Se muestran aparte, siempre con su
// fuente, y no cuentan como dato de tienda.
//
// Reglas: solo fuentes de la propia cadena (nunca prensa ni agregadores). Solo
// lo que dice la nota: si no da la hora de apertura, no se pone. `marcas`
// limita el aviso a esas enseñas (Consum sí, Charter no, porque la nota no la
// nombra). Las fechas pasadas dejan de mostrarse solas.

export const AVISOS = [
  {
    chain: 'mercadona',
    dates: ['2026-12-24', '2026-12-31'],
    closes: '18:00',
    scope: 'todas sus tiendas',
    source: {
      label: 'nota de prensa',
      url: 'https://info.mercadona.es/es/actualidad/mercadona-adelanta-a-las-1800-horas-su-horario-de-cierre-en-nochebuena-y-nochevieja/news',
      date: '2026-11-23',
    },
  },
  {
    chain: 'consum',
    marcas: ['Consum'],
    dates: ['2026-12-24', '2026-12-31'],
    closes: '18:00',
    scope: 'sus supermercados Consum',
    source: {
      label: 'nota de prensa',
      url: 'https://www.consum.es/prensa/consum-conciliacion-horarios-navidad/',
      date: '2026-11-23',
    },
  },
  {
    chain: 'froiz',
    dates: ['2026-12-24', '2026-12-31'],
    closes: '19:00',
    scope: 'todos sus supermercados, hipermercados y cash&carry',
    // Excepción que da la propia nota: Toledo y Talavera de la Reina (las dos
    // tiendas de la provincia de Toledo, código postal 45). Por tienda se aplica
    // sola; en las páginas de cadena se cuenta aparte.
    salvo: { provincias: ['45'], closes: '18:00', texto: 'Toledo y Talavera de la Reina' },
    source: {
      label: 'aviso',
      url: 'https://froiz.es/abrimos-en-diciembre-2026/',
      date: '2026-12-18',
    },
  },
];

/**
 * Copia del aviso lista para mostrar. Con tienda, aplica su excepción si le toca.
 * Sin tienda (páginas de cadena o de municipio con varias), la excepción se
 * cuenta en `scope` y en `hora` para que ninguna cifra quede sin matiz.
 */
function resolver(a, store, province = store?.province) {
  if (!a.salvo) return { ...a, hora: a.closes };
  const { provincias, closes, texto } = a.salvo;
  if (province) {
    return provincias.includes(province.code)
      ? { ...a, closes, hora: closes, scope: texto }
      : { ...a, hora: a.closes };
  }
  return {
    ...a,
    hora: `${a.closes} (${closes} en ${texto})`,
    scope: `${a.scope}, salvo en ${texto}, donde cierra a las ${closes}`,
  };
}

/** Aviso de la cadena para esa fecha, o null. Con `store`, respeta `marcas` y excepciones. */
export function avisoPara(chainId, date, store = null) {
  const a = AVISOS.find((x) => x.chain === chainId && x.dates.includes(date)
    && (!store || !x.marcas || x.marcas.includes(store.brand)));
  return a ? resolver(a, store) : null;
}

/** Avisos con alguna fecha entre hoy y hoy + `dias`, cada uno con sus fechas vigentes. */
export function avisosProximos(chainId, today, dias = 21, store = null, province = store?.province) {
  const limit = new Date(Date.parse(`${today}T12:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10);
  return AVISOS
    .filter((a) => a.chain === chainId && (!store || !a.marcas || a.marcas.includes(store.brand)))
    .map((a) => ({ ...resolver(a, store, province), dates: a.dates.filter((d) => d >= today && d <= limit) }))
    .filter((a) => a.dates.length > 0);
}
