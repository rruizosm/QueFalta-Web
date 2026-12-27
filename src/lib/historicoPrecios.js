// Histórico de precios: lectura de Supabase (función price_history_for). Lo usan
// las fichas al compilar (lib/productoSeo.js) y la ficha base del navegador.
// Una fila por cambio de precio; sin ofertas. La serie puede mezclar zonas.
import { rest } from './comparadorApi.js';

// Cadenas de la web sin histórico (decidido al crearlo).
const WITHOUT = new Set(['alcampo']);
export const hasHistory = (store) => !WITHOUT.has(store);

/** Series de unos productos (máx. 500): Map(id → { zone, h: [[fecha, precio]…], checks: [fecha…] }). */
export async function fetchHistories(store, ids, { signal } = {}) {
  const out = new Map();
  if (!hasHistory(store) || !ids.length) return out;
  const rows = await rest('rpc/price_history_for', { body: { p_store: store, p_ids: ids.map(String) }, signal });
  for (const r of rows ?? []) {
    const h = r.history.map(([d, p]) => [d, Number(p)]);
    // Días con precio comprobado: los de cada cambio y los controles posteriores.
    const checks = [...new Set([...h.map(([d]) => d), ...r.checks.filter((d) => d >= h[0][0])])].sort();
    out.set(String(r.product_id), { zone: r.zone, h, checks });
  }
  return out;
}

/** Contexto por cadena: Map(store → { products, up, down }). Solo al compilar. */
export async function fetchHistorySummary() {
  const rows = await rest('rpc/price_history_summary', { body: {} });
  return new Map((rows ?? []).map((r) => [r.store, { products: r.products, up: r.up, down: r.down }]));
}

/**
 * ¿Se puede enseñar la serie? Debe terminar en el precio de la ficha (no, con
 * oferta o precio de otra zona) y tener más de un control.
 */
export const usableHistory = (raw, price) => !!raw && Math.abs(raw.h.at(-1)[1] - price) < 0.005 && raw.checks.length > 1;
