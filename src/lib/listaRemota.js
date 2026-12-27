// Lista de la compra de la web ↔ cesta del grupo en Supabase (solo con sesión).
//
// Sin sesión la lista vive en este navegador (lib/listaCompra.js, `qf-lista`).
// Con sesión, esa misma clave pasa a ser una copia de la cesta del grupo activo
// (la que se ve en la app), y los cambios se suben así:
//   - productos sin `rid` (fila de list_items): altas pendientes;
//   - `qty` distinta de `rq` (las unidades que tenía la fila): cambio pendiente;
//   - filas quitadas aquí: se apuntan en `qf-lista-borrados` hasta borrarlas.
// Una sola cola hace subir → leer de nuevo, así un clic y una recarga a la vez no
// duplican nada. Lo que había en la lista antes de entrar se suma a la cesta.
//
// `qf-lista-remota` = { uid, groupId, groupName, listId, premium } dice que la
// lista está enlazada; lo leen sin cargar Supabase las operaciones de listaCompra.js.
import { authClient } from './auth.js';
import {
  ACTIVE_EVENT, addProductToList, deleteItems, ensureGroupList, fetchListItems, fetchMyGroups,
  freeGroupIds, isPremium, readActiveGroup, setItemQuantity, writeActiveGroup,
} from './cesta.js';
import { LISTA_EVENT, LISTA_KEY, REMOTE_KEY, TOMBSTONE_KEY, listaUid, listaVersion, readLista, readRemote } from './listaCompra.js';
import { fetchProductDetail } from './productoApi.js';

const readCp = () => { try { const cp = localStorage.getItem('qf-cp'); return /^\d{5}$/.test(cp ?? '') ? cp : null; } catch { return null; } };
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { if (value == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin almacenamiento */ } };

let queue = Promise.resolve();
const enqueue = (job) => (queue = queue.then(job, job).catch((err) => console.warn('[lista] sincronización', err)));

/** Grupo enlazado: el activo de este navegador o, si no hay, la primera cesta gratuita. */
async function resolveTarget(user) {
  const { data: profile } = await authClient().from('profiles').select('premium_until').eq('id', user.id).maybeSingle();
  const premium = isPremium(profile?.premium_until);
  const groups = await fetchMyGroups(user.id);
  const usable = premium ? groups : groups.filter((g) => freeGroupIds(groups).has(g.id));
  const stored = readActiveGroup(user.id);
  const group = usable.find((g) => g.id === stored?.groupId) ?? (stored ? null : usable[0]);
  if (!group) return { premium, target: null };
  const listId = stored?.groupId === group.id && stored.listId ? stored.listId : await ensureGroupList(group.id, group.name, user.id);
  if (!stored || stored.groupId !== group.id || stored.listId !== listId) {
    writeActiveGroup(user.id, { groupId: group.id, groupName: group.name, icon: group.icon, listId });
  }
  return { premium, target: { uid: user.id, groupId: group.id, groupName: group.name, listId, premium } };
}

async function detailFor(item) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const d = await fetchProductDetail(item.store, item.id, { cp: readCp() || null, signal: ctrl.signal });
    clearTimeout(timer);
    return d ? { name: d.label || item.name, price: d.price ?? null, image: d.image ?? null, category: d.category || null } : {};
  } catch { return {}; }
}

/** Apunta en la copia local lo ya subido, sin contarlo como cambio nuevo. */
function patchLocal(uid, fields) {
  const items = read(LISTA_KEY, []);
  if (!Array.isArray(items)) return;
  save(LISTA_KEY, items.map((i) => (i && `${i.store}:${i.id}` === uid ? { ...i, ...fields } : i)));
}

/** Sube lo pendiente y vuelve a leer la cesta. */
async function push(target) {
  const tomb = read(TOMBSTONE_KEY, []);
  if (tomb.length) {
    await deleteItems(tomb);
    save(TOMBSTONE_KEY, null);
  }
  for (const item of readLista()) {
    if (!item.rid) {
      const extra = await detailFor(item);
      const rid = await addProductToList(target.listId, target.uid, { store: item.store, id: item.id, qty: item.qty, ...extra, name: extra.name || item.name });
      patchLocal(listaUid(item), { rid, rids: [rid], rq: item.qty });
    } else if (item.rq != null && item.qty !== item.rq) {
      const [first, ...rest] = item.rids ?? [item.rid];
      if (rest.length) await deleteItems(rest); // filas repetidas: quedan en una
      await setItemQuantity(first, item.qty);
      patchLocal(listaUid(item), { rid: first, rids: [first], rq: item.qty });
    }
  }
}

async function pull(target, since) {
  const rows = await fetchListItems(target.listId);
  // Algo cambió aquí mientras tanto: ya hay otra subida en camino, que leerá después.
  if (listaVersion() !== since) return;
  const urls = new Map(readLista().map((i) => [listaUid(i), i.url]));
  const merged = new Map();
  for (const r of rows) {
    if (r.inCart || !r.store || !r.id) continue; // recogidos y notas sueltas: solo en el perfil
    const uid = `${r.store}:${r.id}`;
    const prev = merged.get(uid);
    if (prev) { prev.qty += r.qty; prev.rq = prev.qty; prev.rids.push(r.rid); continue; }
    merged.set(uid, { store: r.store, id: String(r.id), name: r.name, url: urls.get(uid) || '', qty: r.qty, rid: r.rid, rq: r.qty, rids: [r.rid] });
  }
  // Lo último añadido primero, como la lista local.
  const items = [...merged.values()].reverse().map((i) => ({ ...i, qty: Math.min(99, Math.max(1, Math.round(i.qty))) }));
  save(LISTA_KEY, items.length ? items : null);
  window.dispatchEvent(new Event(LISTA_EVENT));
}

function currentUser() {
  return read('qf-auth', null)?.user ?? null;
}

/** Enlaza la lista con la cesta del grupo activo y sincroniza. */
export function syncLista({ relink = false } = {}) {
  return enqueue(async () => {
    const user = currentUser();
    if (!user) { save(REMOTE_KEY, null); return; }
    let target = readRemote();
    if (relink || !target || target.uid !== user.id) {
      const resolved = await resolveTarget(user);
      target = resolved.target;
      // Sin grupo no hay dónde guardar: la lista sigue en el navegador.
      save(REMOTE_KEY, target ?? { uid: user.id, premium: resolved.premium, listId: null });
      window.dispatchEvent(new Event(LISTA_EVENT));
    }
    if (!target?.listId) return;
    const since = listaVersion();
    await push(target);
    await pull(target, since);
  });
}

let debounce = 0;
/** Tras un cambio local: sube en cuanto se calme (varios clics seguidos = una vez). */
export function scheduleSync() {
  clearTimeout(debounce);
  debounce = setTimeout(() => syncLista(), 400);
}

let started = false;
export function startListaRemota() {
  if (started) return;
  started = true;
  syncLista({ relink: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncLista(); });
  window.addEventListener(ACTIVE_EVENT, () => syncLista({ relink: true }));
  window.addEventListener('qf-auth', () => syncLista({ relink: true }));
}
