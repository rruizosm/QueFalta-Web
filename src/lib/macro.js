// macro.js — series macroeconómicas oficiales para el blog (INE y BCE).
//
// Se leen AL COMPILAR desde las APIs públicas, sin clave:
//   INE  https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/<código>
//   BCE  https://data-api.ecb.europa.eu/service/data/<flujo>/<clave>
// Si una API no responde, se usa la copia de src/data/macro-snapshot.js
// (se regenera con `node scripts/macro-snapshot.mjs`), así la compilación
// nunca falla por un servicio externo.
//
// OJO con el INE: desde enero de 2026 el IPC usa base 2025 y ECOICOP v2. Las
// series de la base antigua (p. ej. IPC251856) siguen respondiendo pero se
// cortaron en diciembre de 2025. Usar siempre los códigos de las tablas nuevas.

import { SNAPSHOT as snapshot } from '../data/macro-snapshot.js';

/** Catálogo de series. `frecuencia`: M mensual, Q trimestral. */
export const SERIES = {
  ipc_general: { fuente: 'INE', codigo: 'IPC290750', nombre: 'IPC general', detalle: 'Variación anual del índice general', unidad: '%', frecuencia: 'M' },
  ipc_alimentos: { fuente: 'INE', codigo: 'IPC290754', nombre: 'IPC alimentos', detalle: 'Alimentos y bebidas no alcohólicas, variación anual', unidad: '%', frecuencia: 'M' },
  ipc_subyacente: { fuente: 'INE', codigo: 'IPC292510', nombre: 'Inflación subyacente', detalle: 'General sin alimentos no elaborados ni productos energéticos, variación anual', unidad: '%', frecuencia: 'M' },
  ipc_energia: { fuente: 'INE', codigo: 'IPC292458', nombre: 'IPC energía', detalle: 'Productos energéticos, variación anual', unidad: '%', frecuencia: 'M' },
  ipc_electricidad: { fuente: 'INE', codigo: 'IPC290830', nombre: 'IPC electricidad y gas', detalle: 'Electricidad, gas y otros combustibles, variación anual', unidad: '%', frecuencia: 'M' },
  ipc_alquiler: { fuente: 'INE', codigo: 'IPC290886', nombre: 'IPC alquiler', detalle: 'Alquiler de vivienda, variación anual', unidad: '%', frecuencia: 'M' },
  ipc_indice: { fuente: 'INE', codigo: 'IPC290751', nombre: 'Índice de precios', detalle: 'Índice general del IPC', unidad: '', frecuencia: 'M' },
  euribor_12m: { fuente: 'BCE', codigo: 'FM/M.U2.EUR.RT.MM.EURIBOR1YD_.HSTA', nombre: 'Euríbor a 12 meses', detalle: 'Media mensual', unidad: '%', frecuencia: 'M' },
  euribor_3m: { fuente: 'BCE', codigo: 'FM/M.U2.EUR.RT.MM.EURIBOR3MD_.HSTA', nombre: 'Euríbor a 3 meses', detalle: 'Media mensual', unidad: '%', frecuencia: 'M' },
  bce_deposito: { fuente: 'BCE', codigo: 'FM/D.U2.EUR.4F.KR.DFR.LEV', nombre: 'Tipo de depósito del BCE', detalle: 'Facilidad de depósito, valor a fin de mes', unidad: '%', frecuencia: 'M', diaria: true },
  bce_refi: { fuente: 'BCE', codigo: 'FM/D.U2.EUR.4F.KR.MRR_FR.LEV', nombre: 'Tipo de las operaciones principales', detalle: 'Operaciones principales de financiación, valor a fin de mes', unidad: '%', frecuencia: 'M', diaria: true },
  bono10_es: { fuente: 'BCE', codigo: 'IRS/M.ES.L.L40.CI.0000.EUR.N.Z', nombre: 'Bono español a 10 años', detalle: 'Rendimiento, media mensual', unidad: '%', frecuencia: 'M' },
  bono10_de: { fuente: 'BCE', codigo: 'IRS/M.DE.L.L40.CI.0000.EUR.N.Z', nombre: 'Bono alemán a 10 años', detalle: 'Rendimiento, media mensual', unidad: '%', frecuencia: 'M' },
  paro_es: { fuente: 'BCE', codigo: 'LFSI/M.ES.S.UNEHRT.TOTAL0.15_74.T', nombre: 'Tasa de paro', detalle: 'España, 15 a 74 años, desestacionalizada (Eurostat)', unidad: '%', frecuencia: 'M' },
  pib_es_anual: { fuente: 'BCE', codigo: 'MNA/Q.Y.ES.W2.S1.S1.B.B1GQ._Z._Z._Z.XDC.LR.GY', nombre: 'PIB, crecimiento anual', detalle: 'España, volumen, variación interanual', unidad: '%', frecuencia: 'Q' },
  pib_es_volumen: { fuente: 'BCE', codigo: 'MNA/Q.Y.ES.W2.S1.S1.B.B1GQ._Z._Z._Z.EUR.LR.N', nombre: 'PIB en volumen', detalle: 'España, millones de euros encadenados', unidad: 'M€', frecuencia: 'Q' },
  deuda_es: { fuente: 'BCE', codigo: 'GFS/Q.N.ES.W0.S13.S1.C.L.LE.GD.T._Z.XDC_R_B1GQ_CY._T.F.V.N._T', nombre: 'Deuda pública', detalle: 'España, % del PIB', unidad: '% PIB', frecuencia: 'Q' },
};

export const FUENTE_URL = {
  INE: 'https://www.ine.es/',
  BCE: 'https://data.ecb.europa.eu/',
};

const UA = 'quefalta-web/1.0 (blog; datos oficiales)';
const DESDE = '2005-01';
const TIMEOUT = 15000;

async function getText(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

const pad = (n) => String(n).padStart(2, '0');

async function fetchIne(codigo) {
  const json = JSON.parse(await getText(`https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/${codigo}?nult=260`));
  return (json.Data || [])
    .filter((d) => d.Valor != null && !d.Secreto)
    .map((d) => ({ t: `${d.Anyo}-${pad(d.FK_Periodo)}`, v: Number(d.Valor) }))
    .filter((p) => p.t >= DESDE)
    .sort((a, b) => (a.t < b.t ? -1 : 1));
}

function parseCsv(text) {
  const [head, ...rows] = text.trim().split(/\r?\n/);
  const cols = head.split(',');
  const iT = cols.indexOf('TIME_PERIOD');
  const iV = cols.indexOf('OBS_VALUE');
  // Ninguna columna de estas series lleva comas entre comillas antes de OBS_VALUE.
  return rows.map((r) => r.split(',')).map((c) => ({ t: c[iT], v: Number(c[iV]) })).filter((p) => p.t && Number.isFinite(p.v));
}

async function fetchEcb(codigo, diaria) {
  const pts = parseCsv(await getText(`https://data-api.ecb.europa.eu/service/data/${codigo}?startPeriod=${DESDE}&format=csvdata`));
  if (!diaria) {
    // Trimestres «2026-Q3» → «2026-T3» para mostrarlos en español.
    return pts.map((p) => ({ t: p.t.replace('-Q', '-T'), v: p.v }));
  }
  // Serie diaria: último valor de cada mes.
  const porMes = new Map();
  for (const p of pts) porMes.set(p.t.slice(0, 7), p.v);
  return [...porMes].map(([t, v]) => ({ t, v }));
}

/** Lee la serie directamente de la API (sin copia). La usa el script de la copia. */
export async function fetchSerieDirecta(id) {
  const meta = SERIES[id];
  return meta.fuente === 'INE' ? fetchIne(meta.codigo) : fetchEcb(meta.codigo, meta.diaria);
}

const cache = new Map();

/** Devuelve { id, ...meta, puntos: [{t, v}], origen: 'api'|'copia' } o null. */
export function getSerie(id) {
  if (cache.has(id)) return cache.get(id);
  const meta = SERIES[id];
  if (!meta) throw new Error(`Serie desconocida: ${id}`);
  const p = (async () => {
    try {
      const puntos = await fetchSerieDirecta(id);
      if (!puntos.length) throw new Error('sin datos');
      return { id, ...meta, puntos, origen: 'api' };
    } catch (err) {
      const copia = snapshot.series?.[id];
      console.warn(`[macro] ${id}: ${err.message}; uso la copia${copia ? '' : ' (no hay)'}`);
      return copia ? { id, ...meta, puntos: copia, origen: 'copia' } : null;
    }
  })();
  cache.set(id, p);
  return p;
}

const ineCache = new Map();

/**
 * Cualquier serie del INE por su código (las subclases del IPC de /precios/,
 * ver src/data/preciosIne.js). Sin copia de respaldo: si el INE no responde,
 * devuelve null y la página se publica sin ese apartado.
 */
export function getSerieIne(codigo) {
  if (!ineCache.has(codigo)) {
    ineCache.set(codigo, fetchIne(codigo).then((p) => (p.length ? p : null)).catch((err) => {
      console.warn(`[macro] ${codigo}: ${err.message}; sin serie`);
      return null;
    }));
  }
  return ineCache.get(codigo);
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** «2026-10» → «octubre de 2026»; «2026-T3» → «tercer trimestre de 2026». */
export function periodoLargo(t) {
  const q = /^(\d{4})-T(\d)$/.exec(t);
  if (q) return `${['primer', 'segundo', 'tercer', 'cuarto'][Number(q[2]) - 1]} trimestre de ${q[1]}`;
  const [y, m] = t.split('-');
  return `${MESES[Number(m) - 1]} de ${y}`;
}

/** «2026-10» → «oct 26»; «2026-T3» → «T3 26». */
export function periodoCorto(t) {
  const q = /^(\d{4})-T(\d)$/.exec(t);
  if (q) return `T${q[2]} ${q[1].slice(2)}`;
  const [y, m] = t.split('-');
  return `${MESES_CORTO[Number(m) - 1]} ${y.slice(2)}`;
}

export const fmtNum = (v, dec = 1) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);
