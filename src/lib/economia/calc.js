// calc.js — cálculos financieros de los ejemplos del blog. Todo es matemática
// con supuestos explícitos (los artículos los dicen al lado del gráfico); no
// hay datos inventados aquí.

const r2 = (v) => Math.round(v * 100) / 100;

/** ['0', '1', …, 'n'] o con prefijo: rango(3, 'Año ') → ['Año 0', …]. */
export const rango = (n, prefijo = '', desde = 0) => Array.from({ length: n - desde + 1 }, (_, i) => `${prefijo}${i + desde}`);

/** Capital al final de cada año con interés compuesto anual y aportación anual al final del año. */
export function compuesto(capital, tasa, anios, aporteAnual = 0) {
  const out = [r2(capital)];
  let c = capital;
  for (let a = 1; a <= anios; a++) { c = c * (1 + tasa / 100) + aporteAnual; out.push(r2(c)); }
  return out;
}

/** Igual que compuesto() pero con aportación MENSUAL y capitalización mensual. Valor a final de cada año. */
export function compuestoMensual(capital, tasa, anios, aporteMensual = 0) {
  const out = [r2(capital)];
  let c = capital;
  const i = tasa / 100 / 12;
  for (let m = 1; m <= anios * 12; m++) { c = c * (1 + i) + aporteMensual; if (m % 12 === 0) out.push(r2(c)); }
  return out;
}

/** Solo lo aportado (sin intereses), para comparar. */
export const aportado = (capital, anios, aporteAnual = 0) => Array.from({ length: anios + 1 }, (_, a) => r2(capital + aporteAnual * a));

/** Interés simple (los intereses no generan intereses). */
export const simple = (capital, tasa, anios) => Array.from({ length: anios + 1 }, (_, a) => r2(capital * (1 + (tasa / 100) * a)));

/** Poder de compra de un capital quieto con una inflación anual constante. */
export const poderCompra = (capital, inflacion, anios) => Array.from({ length: anios + 1 }, (_, a) => r2(capital / (1 + inflacion / 100) ** a));

/** Años para duplicar con interés compuesto (exacto). */
export const aniosDuplicar = (tasa) => Math.log(2) / Math.log(1 + tasa / 100);

/** Cuota mensual de un préstamo francés. */
export function cuota(capital, tasa, anios) {
  const i = tasa / 100 / 12;
  const n = anios * 12;
  if (i === 0) return r2(capital / n);
  return r2((capital * i) / (1 - (1 + i) ** -n));
}

/** Saldo pendiente al final de cada año de un préstamo francés. */
export function saldos(capital, tasa, anios) {
  const i = tasa / 100 / 12;
  const q = cuota(capital, tasa, anios);
  const out = [r2(capital)];
  let s = capital;
  for (let m = 1; m <= anios * 12; m++) { s = s * (1 + i) - q; if (m % 12 === 0) out.push(r2(Math.max(s, 0))); }
  return out;
}

/** Intereses totales pagados en un préstamo francés. */
export const interesesTotales = (capital, tasa, anios) => r2(cuota(capital, tasa, anios) * anios * 12 - capital);

/** Intereses pagados cada año (para ver que al principio casi todo son intereses). */
export function interesesPorAnio(capital, tasa, anios) {
  const i = tasa / 100 / 12;
  const q = cuota(capital, tasa, anios);
  const out = [];
  let s = capital;
  let acum = 0;
  for (let m = 1; m <= anios * 12; m++) {
    const int = s * i;
    acum += int;
    s = s + int - q;
    if (m % 12 === 0) { out.push(r2(acum)); acum = 0; }
  }
  return out;
}

/**
 * Amortización anticipada: un pago extra en el año `alAnio`.
 * Devuelve saldos anuales e intereses totales de: sin amortizar, reduciendo
 * plazo (misma cuota) y reduciendo cuota (mismo plazo).
 */
export function amortizarAnticipado(capital, tasa, anios, extra, alAnio) {
  const i = tasa / 100 / 12;
  const q0 = cuota(capital, tasa, anios);
  const sim = (modo) => {
    let s = capital;
    let q = q0;
    let intereses = 0;
    const sal = [r2(capital)];
    let mes = 0;
    while (s > 0.005 && mes < anios * 12 + 1) {
      mes++;
      const int = s * i;
      intereses += int;
      s = s + int - Math.min(q, s + int);
      if (mes === alAnio * 12 && modo !== 'ninguno') {
        s = Math.max(s - extra, 0);
        if (modo === 'cuota') {
          const restantes = anios * 12 - mes;
          q = restantes > 0 ? (s * i) / (1 - (1 + i) ** -restantes) : s;
        }
      }
      if (mes % 12 === 0) sal.push(r2(Math.max(s, 0)));
    }
    while (sal.length < anios + 1) sal.push(0);
    return { saldos: sal, intereses: r2(intereses), meses: mes, cuotaFinal: r2(q) };
  };
  return { ninguno: sim('ninguno'), plazo: sim('plazo'), cuota: sim('cuota') };
}

/** TAE a partir del TIN nominal y las liquidaciones al año. */
export const tae = (tin, liquidacionesAnio) => r2(((1 + tin / 100 / liquidacionesAnio) ** liquidacionesAnio - 1) * 100);

/**
 * Deuda con cuota fija (p. ej. tarjeta revolving): saldo al final de cada mes
 * hasta saldarla (o tope de meses). TAE anual → tipo mensual equivalente.
 */
export function deudaCuotaFija(deuda, taeAnual, cuotaMes, maxMeses = 600) {
  const i = (1 + taeAnual / 100) ** (1 / 12) - 1;
  let s = deuda;
  let pagado = 0;
  const saldosMes = [r2(s)];
  let m = 0;
  while (s > 0.005 && m < maxMeses) {
    m++;
    s = s * (1 + i);
    const pago = Math.min(cuotaMes, s);
    s -= pago;
    pagado += pago;
    saldosMes.push(r2(s));
  }
  return { meses: m, pagado: r2(pagado), intereses: r2(pagado - deuda + Math.max(s, 0) * 0), saldada: s <= 0.005, saldos: saldosMes };
}

/** Muestra cada `paso` elementos (para series mensuales largas), incluyendo el último. */
export function muestrear(arr, paso) {
  const out = arr.filter((_, i) => i % paso === 0);
  if ((arr.length - 1) % paso !== 0) out.push(arr.at(-1));
  return out;
}

/**
 * Salir de varias deudas con un presupuesto mensual fijo.
 * estrategia: 'avalancha' (primero el tipo más alto) o 'bola' (primero el saldo más pequeño).
 * deudas: [{ nombre, saldo, tae, minimo }]
 */
export function pagarDeudas(deudas, presupuesto, estrategia) {
  const ds = deudas.map((d) => ({ ...d, i: (1 + d.tae / 100) ** (1 / 12) - 1 }));
  let m = 0;
  let intereses = 0;
  const total = [r2(ds.reduce((a, d) => a + d.saldo, 0))];
  const orden = () => ds.filter((d) => d.saldo > 0.005).sort((a, b) => (estrategia === 'avalancha' ? b.tae - a.tae : a.saldo - b.saldo));
  while (ds.some((d) => d.saldo > 0.005) && m < 600) {
    m++;
    for (const d of ds) { if (d.saldo > 0) { const int = d.saldo * d.i; d.saldo += int; intereses += int; } }
    let resto = presupuesto;
    for (const d of ds) { if (d.saldo > 0) { const p = Math.min(d.minimo, d.saldo); d.saldo -= p; resto -= p; } }
    for (const d of orden()) { if (resto <= 0) break; const p = Math.min(resto, d.saldo); d.saldo -= p; resto -= p; }
    total.push(r2(ds.reduce((a, d) => a + Math.max(d.saldo, 0), 0)));
  }
  return { meses: m, intereses: r2(intereses), total };
}

/** Valor de una inversión con rentabilidad bruta y comisión anual. */
export const conComision = (capital, rentabilidad, comision, anios, aporteAnual = 0) => compuesto(capital, rentabilidad - comision, anios, aporteAnual);

/** Formato de euros sin decimales para usar dentro del texto MDX. */
export const eur = (v) => `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(v))} €`;
export const eur2 = (v) => `${new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)} €`;
export const num = (v, dec = 1) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);
