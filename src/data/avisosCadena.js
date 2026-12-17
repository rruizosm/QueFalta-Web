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
];

/** Aviso de la cadena para esa fecha, o null. Con `store`, respeta `marcas`. */
export function avisoPara(chainId, date, store = null) {
  return AVISOS.find((a) => a.chain === chainId && a.dates.includes(date)
    && (!store || !a.marcas || a.marcas.includes(store.brand))) ?? null;
}

/** Avisos con alguna fecha entre hoy y hoy + `dias`, cada uno con sus fechas vigentes. */
export function avisosProximos(chainId, today, dias = 21, store = null) {
  const limit = new Date(Date.parse(`${today}T12:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10);
  return AVISOS
    .filter((a) => a.chain === chainId && (!store || !a.marcas || a.marcas.includes(store.brand)))
    .map((a) => ({ ...a, dates: a.dates.filter((d) => d >= today && d <= limit) }))
    .filter((a) => a.dates.length > 0);
}
