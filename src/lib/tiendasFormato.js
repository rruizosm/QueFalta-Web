// Textos de horario de las tiendas. Sin dependencias: lo usan la compilación y
// el script del navegador (components/tiendas/TiendasShell.astro).
//
// Un día es [fecha, estado, abre, cierra, código, abre2, cierra2]: estado o(pen)
// · c(losed) · r(eforma); horas «HH:MM» o null, con segundo tramo si el horario
// es partido. Código null en días corrientes; si no, C, FA, FM, CR (Mercadona),
// HOLIDAY o SUNDAY_* (Lidl), T (cerrada temporalmente) o N (aún sin abrir).
// Carrefour usa C, FA y FM. Un cierre «24:00» es medianoche; un cierre anterior
// a la apertura, de madrugada.

export const hora = (t) => (t ? t.replace(/^0/, '') : '');

/** Domingo de apertura o festivo (los cierres temporales no lo son). */
export const esEspecial = (dia) => Boolean(dia[4]) && !['T', 'N', 'WEEKLY', 'PUBLISHED'].includes(dia[4]);

const tramos = (dia) => [[dia[2], dia[3]], [dia[5], dia[6]]].filter(([abre]) => abre);

const todoElDia = (dia) => dia[2] === '00:00' && dia[3] === '24:00';

/** «de 9:00 a 14:00 y de 16:00 a 21:00». */
export const franja = (dia) => (todoElDia(dia)
  ? 'las 24 horas'
  : tramos(dia).map(([a, c]) => `de ${hora(a)} a ${hora(c)}`).join(' y '));

/** Texto de un día, sin «hoy»: vale aunque la página se lea otro día. */
export function textoDia(dia) {
  const [, estado, abre, , codigo] = dia;
  if (estado === 'r') return 'Cerrado por reforma';
  if (estado === 'c') return codigo === 'T' ? 'Cerrado temporalmente' : codigo === 'N' ? 'Aún sin abrir' : codigo === 'WEEKLY' ? 'Cerrado (horario habitual)' : 'Cerrado';
  if (abre && todoElDia(dia)) return 'Abierto 24 horas';
  if (abre) return tramos(dia).map(([a, c]) => `${hora(a)} – ${hora(c)}`).join(' y ') + (codigo === 'WEEKLY' ? ' (horario habitual)' : '');
  if (codigo === 'FA') return 'Festivo: abre todo el día (horario por confirmar)';
  if (codigo === 'FM') return 'Festivo: abre medio día (horario por confirmar)';
  return 'Abre (horario por confirmar)';
}

/** El día como predicado de una frase: «abre de 9:00 a 21:30», «está cerrado»… */
export function fraseDia(dia) {
  if (!dia) return 'no tiene horario publicado todavía';
  const [, estado, abre, , codigo] = dia;
  if (estado === 'r') return 'está cerrado por reforma';
  if (estado === 'c') return codigo === 'T' ? 'está cerrado temporalmente' : codigo === 'N' ? 'aún no ha abierto' : codigo === 'WEEKLY' ? 'está cerrado según su horario habitual' : 'está cerrado';
  if (abre) return `abre ${franja(dia)}${codigo === 'WEEKLY' ? ' según su horario habitual' : ''}`;
  if (codigo === 'FA') return 'abre todo el día (horario por confirmar)';
  if (codigo === 'FM') return 'abre medio día (horario por confirmar)';
  return 'abre (horario por confirmar)';
}

const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const deMadrugada = (a, c) => min(c) <= min(a);

/**
 * Estado en el momento `minutos` (desde medianoche) del día dado. `ayer` sirve
 * para saber si de madrugada sigue abierta desde el día anterior.
 */
export function textoAhora(dia, minutos, ayer) {
  const pendiente = ayer?.[1] === 'o'
    ? tramos(ayer).find(([a, c]) => deMadrugada(a, c) && minutos < min(c))
    : null;
  if (pendiente) return { texto: `Abierta ahora · cierra a las ${hora(pendiente[1])}`, abierto: true };
  if (!dia) return { texto: 'Sin horario publicado para hoy', abierto: false };
  const [, estado, abre, , codigo] = dia;
  if (estado === 'r') return { texto: 'Cerrada por reforma', abierto: false };
  if (estado === 'c') {
    const texto = codigo === 'T' ? 'Cerrada temporalmente' : codigo === 'N' ? 'Aún sin abrir' : 'Hoy cerrada';
    return { texto, abierto: false };
  }
  if (!abre) return { texto: `Hoy: ${textoDia(dia).toLowerCase()}`, abierto: false };
  if (todoElDia(dia)) return { texto: 'Abierta ahora · 24 horas', abierto: true };
  const hoy = tramos(dia);
  for (const [a, c] of hoy) {
    // Sin dato de ayer, de madrugada no se sabe si sigue abierta: solo el horario.
    if (!ayer && deMadrugada(a, c) && minutos < min(c)) return { texto: `Hoy: ${textoDia(dia)}`, abierto: false };
    if (minutos < min(a)) return { texto: `Cerrada ahora · abre a las ${hora(a)}`, abierto: false };
    const cierre = deMadrugada(a, c) ? min(c) + 1440 : min(c);
    if (minutos < cierre) return { texto: `Abierta ahora · cierra a las ${hora(c)}`, abierto: true };
  }
  return { texto: `Cerrada ahora · hoy cerró a las ${hora(hoy[hoy.length - 1][1])}`, abierto: false };
}

const utc = (iso) => new Date(`${iso}T12:00:00Z`);
export const fechaLarga = (iso) => utc(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const fechaDia = (iso) => {
  const s = utc(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Aviso de cierre temporal o apertura prevista, o null si no hay nada que avisar. */
export function avisoEstado({ status, statusFrom, statusTo }, today) {
  const futura = statusTo && statusTo >= today ? statusTo : null;
  if (status === 'temp_closed') return futura ? `Cierre temporal anunciado hasta el ${fechaLarga(futura)}` : 'Cerrada temporalmente';
  if (status === 'to_be_temp_closed' && statusFrom) {
    return statusTo && statusTo !== statusFrom
      ? `Cierre temporal previsto del ${fechaLarga(statusFrom)} al ${fechaLarga(statusTo)}`
      : `Cierre temporal previsto el ${fechaLarga(statusFrom)}`;
  }
  if (status === 'new_opening') return statusFrom ? `Apertura prevista el ${fechaLarga(statusFrom)}` : 'Próxima apertura';
  return null;
}

export const plural = (n, uno, varios) => `${n.toLocaleString('es-ES')} ${n === 1 ? uno : varios}`;
export const tiendas = (n) => plural(n, 'tienda', 'tiendas');
/** «A, B y C». Une por posiciones, no por comas: las direcciones ya llevan coma («C/ Ager, 4»). */
export const lista = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`);

/** «27 nov», para títulos con fecha. */
export const fechaCorta = (iso) => utc(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '');
