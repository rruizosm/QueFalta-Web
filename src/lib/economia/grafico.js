// Utilidades de los gráficos del blog: formato de números y escalas.

const nf = (dec) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });

/** 4.9 + '%' → «4,9 %»; 1200 + '€' → «1.200 €». */
export function fmt(v, dec = 1, unidad = '') {
  if (v == null || !Number.isFinite(v)) return '—';
  const n = nf(dec).format(v);
  return unidad ? `${n} ${unidad}` : n;
}

/** Paso «bonito» (1, 2, 2,5 o 5 × 10^k) para unas 4-5 marcas. */
function niceStep(range, ticks = 4) {
  const raw = range / ticks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const r = raw / mag;
  const nice = r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10;
  return nice * mag;
}

/** Dominio y marcas del eje Y. */
export function escalaY(valores, { cero = false, extra = [] } = {}) {
  const vs = [...valores.filter((v) => v != null && Number.isFinite(v)), ...extra];
  let min = Math.min(...vs);
  let max = Math.max(...vs);
  if (cero) { min = Math.min(min, 0); max = Math.max(max, 0); }
  if (min === max) { min -= 1; max += 1; }
  const step = niceStep(max - min);
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let t = lo; t <= hi + step / 1e6; t += step) ticks.push(Number(t.toFixed(10)));
  const dec = step < 1 ? (step < 0.1 ? 2 : 1) : (Number.isInteger(step) ? 0 : 1);
  return { lo, hi, ticks, dec };
}

/** Índices de las etiquetas del eje X que se muestran (incluye primera y última). */
export function indicesEtiquetas(n, max = 6) {
  if (n <= max) return [...Array(n).keys()];
  const out = new Set([0, n - 1]);
  const step = (n - 1) / (max - 1);
  for (let i = 1; i < max - 1; i++) out.add(Math.round(i * step));
  return [...out].sort((a, b) => a - b);
}
