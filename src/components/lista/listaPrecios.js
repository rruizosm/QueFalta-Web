import { useEffect, useRef, useState } from 'react';
import { storesForPostalCode } from '../../data/comparadorZonas.js';
import { fetchProductDetail } from '../../lib/productoApi.js';
import { listaUid, readLista } from '../../lib/listaCompra.js';
import { listaStores } from '../../lib/listaCadenas.js';
import { findEquivalents } from '../../lib/listaEquivalentes.js';

// Precios de la lista de la compra y lo que costaría en cada cadena. Lo usan el
// panel de la lista (ListaPanel.jsx) y la página /comparar-cesta/
// (CompararCesta.jsx): los dos leen y guardan la misma caché del navegador.

/* ───────────── Precios: guardados un día en este navegador ───────────── */

const PRICES_KEY = 'qf-lista-precios';
const FRESH = 24 * 3600e3;
// Si alguna cadena no respondió, se reintenta, pero no en cada página.
const RETRY = 5 * 60e3;

function readPrices() {
  try { return JSON.parse(localStorage.getItem(PRICES_KEY) ?? '{}') ?? {}; } catch { return {}; }
}

function savePrices(prices) {
  try { localStorage.setItem(PRICES_KEY, JSON.stringify(prices)); } catch { /* se volverá a pedir */ }
}

const complete = (e, store) => e.own === null || listaStores(e.cp).every((s) => s.key === store || s.key in e.matches);
const fresh = (e, item, cp, lang) => !!e && e.cp === cp && e.lang === lang
  && Date.now() - e.at < (!e.failed && complete(e, item.store) ? FRESH : RETRY);

export const operates = (store, cp) => !cp || storesForPostalCode(cp).some((s) => s.key === store);

/** Precio del producto en su cadena y sus equivalentes en las demás. */
async function loadPrices(item, cp, lang, signal) {
  const base = { at: Date.now(), cp, lang };
  try {
    const d = await fetchProductDetail(item.store, item.id, { cp: operates(item.store, cp) ? cp : null, lang, signal });
    if (!d) return { ...base, own: null, matches: {} };
    const own = { name: d.label, price: d.price, format: d.format, image: d.image };
    return { ...base, own, matches: await findEquivalents(d, { cp, lang, signal }) };
  } catch {
    return { ...base, failed: true, matches: {} };
  }
}

export function usePrices(items, cp, lang) {
  const [prices, setPrices] = useState(readPrices);
  const busy = useRef(new Map()); // uid → AbortController
  const alive = useRef(prices);
  alive.current = prices;

  // Otro código postal: lo que estuviera en marcha ya no sirve.
  useEffect(() => () => {
    for (const c of busy.current.values()) c.abort();
    busy.current.clear();
  }, [cp, lang]);

  const uids = items.map(listaUid).join(' ');
  useEffect(() => {
    const inList = new Set(items.map(listaUid));
    for (const [uid, c] of busy.current) if (!inList.has(uid)) { c.abort(); busy.current.delete(uid); }
    const todo = items.filter((i) => !busy.current.has(listaUid(i)) && !fresh(alive.current[listaUid(i)], i, cp, lang));
    const ctrls = todo.map((i) => { const c = new AbortController(); busy.current.set(listaUid(i), c); return c; });
    let next = 0;
    // De dos en dos, para no lanzar de golpe las consultas de toda la lista.
    const worker = async () => {
      while (next < todo.length) {
        const n = next; next += 1;
        const uid = listaUid(todo[n]);
        const { signal } = ctrls[n];
        if (signal.aborted) continue;
        const entry = await loadPrices(todo[n], cp, lang, signal);
        if (signal.aborted) continue;
        busy.current.delete(uid);
        // Se guarda solo lo que sigue en la lista.
        const kept = new Set(readLista().map(listaUid));
        alive.current = Object.fromEntries(Object.entries({ ...alive.current, [uid]: entry }).filter(([k]) => kept.has(k)));
        savePrices(alive.current);
        setPrices(alive.current);
      }
    };
    worker();
    worker();
  }, [uids, cp, lang]);

  // Lo de otro código postal no se enseña; lo de ayer sí, mientras llega lo nuevo.
  return (uid) => (prices[uid]?.cp === cp && prices[uid]?.lang === lang ? prices[uid] : null);
}

/* ───────────────────────────── Cuentas ───────────────────────────── */

/** Lo que costaría la lista en una cadena, y con qué productos. */
export function storeBasket(store, rows) {
  let total = 0;
  let mine = 0;
  let found = 0;
  let pending = false;
  let failed = false;
  for (const { item, entry } of rows) {
    if (!entry) { pending = true; continue; }
    if (!entry.own) { failed ||= !!entry.failed; continue; }
    const isOwn = item.store === store;
    if (!isOwn && !(store in entry.matches)) { failed = true; continue; }
    const match = isOwn ? { cost: entry.own.price } : entry.matches[store];
    if (match) {
      found += 1;
      total += match.cost * item.qty;
      mine += entry.own.price * item.qty;
    }
  }
  return { total, diff: total - mine, found, pending, failed };
}
