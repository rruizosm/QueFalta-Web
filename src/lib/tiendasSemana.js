// Fechas civiles ISO: usar UTC para que los cambios de hora no alteren la semana.
export function fechasSemana(today) {
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(date);
    day.setUTCDate(day.getUTCDate() + index);
    return day.toISOString().slice(0, 10);
  });
}

/** Hoy y los seis días siguientes: la ficha nunca enseña días ya pasados. */
export function proximosDias(today) {
  const date = new Date(`${today}T12:00:00Z`);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(date);
    day.setUTCDate(day.getUTCDate() + index);
    return day.toISOString().slice(0, 10);
  });
}

/**
 * Días que enseña la ficha. Si la cadena ya ha publicado hoy y los seis días
 * siguientes (Dia, Carrefour, Consum…), esos: nunca días pasados. Si publica
 * por semanas naturales (Mercadona) o solo el día (Lidl), la semana de lunes a
 * domingo, que es lo que hay publicado.
 */
export function diasVisibles(hours, today) {
  const known = new Set(hours.map((day) => day[0]));
  const next = proximosDias(today);
  return next.every((date) => known.has(date))
    ? { dates: next, rolling: true }
    : { dates: fechasSemana(today), rolling: false };
}

export function horarioSemana(hours, today) {
  const byDate = new Map(hours.map((day) => [day[0], day]));
  return diasVisibles(hours, today).dates.map((date) => ({ date, day: byDate.get(date) ?? null }));
}

/** Mismo formato compacto que usa el directorio al compilar. */
export function diasPublicados(rows, status) {
  return rows.map((row) => [
    row.date,
    row.status === 'open' ? 'o' : row.status === 'closed' ? 'c' : 'r',
    row.opens?.slice(0, 5) ?? null,
    row.closes?.slice(0, 5) ?? null,
    ['TEMPORARY_CLOSING', 'PERMANENT_CLOSING'].includes(row.special_code)
      ? (status === 'new_opening' ? 'N' : 'T') : row.special_code,
    row.opens_2?.slice(0, 5) ?? null,
    row.closes_2?.slice(0, 5) ?? null,
  ]);
}
