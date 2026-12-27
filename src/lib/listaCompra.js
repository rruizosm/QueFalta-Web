// Lista de la compra de la web: se guarda en este navegador (localStorage,
// `qf-lista`) como [{ store, id, name, url, qty }], lo último añadido primero. Sin
// dependencias: la carga components/lista/ListaCompra.astro en todas las
// páginas. Los precios y los equivalentes de otras cadenas los busca el panel
// (components/lista/ListaPanel.jsx), que solo se descarga si hay algo en la lista.
//
// Con sesión iniciada y un grupo, la lista es la cesta de ese grupo en Supabase
// (la misma de la app): lib/listaRemota.js la copia aquí y sube los cambios.
// Entonces cada producto lleva también `rid` (fila de list_items), `rq` (sus
// unidades en Supabase) y `rids` (todas sus filas, si estaba repetido).

export const LISTA_KEY = 'qf-lista';
/** Evento de window: la lista ha cambiado (o hay botones nuevos que pintar). */
export const LISTA_EVENT = 'qf-lista';
/** Enlace con la cesta del grupo: { uid, groupId, groupName, listId, premium }. */
export const REMOTE_KEY = 'qf-lista-remota';
/** Filas de list_items quitadas aquí y aún no borradas en Supabase. */
export const TOMBSTONE_KEY = 'qf-lista-borrados';
/** Lo que se lee en el panel sin productos (ListaCompra.astro y ListaPanel.jsx). */
export const LISTA_VACIA = {
  es: { title: 'Tu lista', close: 'Cerrar la lista', count: '0 productos', text: 'Abre un producto y pulsa «Añadir a la lista» para ver lo que te costaría en cada supermercado.', others: 'Tu compra en otros supermercados', zero: '0,00 €' },
  ca: { title: 'La teva llista', close: 'Tancar la llista', count: '0 productes', text: 'Obre un producte i prem «Afegir a la llista» per veure el que et costaria a cada supermercat.', others: 'La teva compra en altres supermercats', zero: '0,00 €' },
};
const MAX_ITEMS = 60;
const MAX_QTY = 99;

export const listaUid = (item) => `${item.store}:${item.id}`;

// Respaldo si el navegador no deja guardar (modo privado estricto).
let memory = [];

export function readLista() {
  try {
    const list = JSON.parse(localStorage.getItem(LISTA_KEY) ?? '[]');
    if (!Array.isArray(list)) return [];
    return list
      .filter((i) => i && typeof i.store === 'string' && i.id != null)
      .map((i) => ({
        store: i.store, id: String(i.id), name: String(i.name ?? ''), url: /^\/(?!\/)/.test(i.url ?? '') ? i.url : '',
        qty: Math.min(MAX_QTY, Math.max(1, Math.round(Number(i.qty)) || 1)),
        ...(typeof i.rid === 'string' ? { rid: i.rid, rq: Number(i.rq) || 0, rids: Array.isArray(i.rids) ? i.rids.filter((x) => typeof x === 'string') : [i.rid] } : {}),
      }));
  } catch {
    return memory;
  }
}

/** Enlace con la cesta del grupo, o null si la lista es solo de este navegador. */
export function readRemote() {
  try {
    const v = JSON.parse(localStorage.getItem(REMOTE_KEY) ?? 'null');
    return v && typeof v.uid === 'string' ? v : null;
  } catch { return null; }
}

/** ¿Hay que subir los cambios? Solo si la lista está enlazada a una cesta. */
function syncLater(removed = []) {
  if (!readRemote()?.listId) return;
  const rids = removed.flatMap((i) => i.rids ?? (i.rid ? [i.rid] : []));
  if (rids.length) {
    try {
      const prev = JSON.parse(localStorage.getItem(TOMBSTONE_KEY) ?? '[]');
      localStorage.setItem(TOMBSTONE_KEY, JSON.stringify([...new Set([...prev, ...rids])]));
    } catch { /* se perderá el borrado si no se puede guardar */ }
  }
  import('./listaRemota.js').then((m) => m.scheduleSync()).catch(() => {});
}

let version = 0;
/** Sube en cada cambio local: una lectura de Supabase más antigua no lo pisa. */
export const listaVersion = () => version;

function write(items) {
  version += 1;
  memory = items;
  try {
    if (items.length) localStorage.setItem(LISTA_KEY, JSON.stringify(items));
    else localStorage.removeItem(LISTA_KEY);
  } catch { /* queda en memoria */ }
  window.dispatchEvent(new Event(LISTA_EVENT));
}

/** Añade un producto; si ya estaba, suma una unidad. `url`: su ficha, si se sabe. */
export function addToLista({ store, id, name, url }) {
  const items = readLista();
  const uid = listaUid({ store, id });
  const old = items.find((i) => listaUid(i) === uid);
  const item = { ...old, store, id: String(id), name: name || old?.name || '', url: url || old?.url || '', qty: Math.min(MAX_QTY, (old?.qty ?? 0) + 1) };
  const next = [item, ...items.filter((i) => i !== old)];
  write(next.slice(0, MAX_ITEMS));
  syncLater(next.slice(MAX_ITEMS));
}

/** Cambia las unidades; con 0 o menos, quita el producto. */
export function setListaQty(uid, qty) {
  const items = readLista();
  write(items.flatMap((i) => (listaUid(i) !== uid ? [i] : qty > 0 ? [{ ...i, qty: Math.min(MAX_QTY, qty) }] : [])));
  syncLater(qty > 0 ? [] : items.filter((i) => listaUid(i) === uid));
}

export function clearLista() {
  const items = readLista();
  write([]);
  syncLater(items);
}
