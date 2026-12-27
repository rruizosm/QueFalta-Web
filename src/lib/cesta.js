// Grupos, cesta e historial de compra en la web: las MISMAS tablas, RPC y reglas
// que la app (MercaAppMobile/src/api/groups.ts, lists.ts y purchases.ts), así lo
// que se hace aquí se ve en el móvil y al revés.
//
//  - groups + group_members: los grupos de la cuenta (RLS solo deja ver los suyos).
//  - shopping_lists: una cesta por grupo («Cesta de <grupo>»).
//  - list_items: los productos de la cesta. Mercadona guarda su id en
//    mercadona_product_id; el resto de cadenas, en store_product_id.
//  - purchases + purchase_items: compras cerradas desde la app.
//
// Sin Plus, solo las 3 primeras cestas (por fecha de entrada en el grupo) se
// pueden usar, como en la app (lib/groupCartLimit.ts). En la web, además, sin
// Plus no se crean más de 3 grupos.
//
// La cesta activa es de cada dispositivo (en la app, AsyncStorage
// `activeCart:<uid>`); aquí, localStorage `qf-cesta:<uid>`.
import { authClient } from './auth.js';
import { createGroup, createGroupRequestKey, ensureGroupList } from './onboarding.js';

export const FREE_GROUP_LIMIT = 3;

const MEMBER_COLS = 'id, name, username, initials, color, avatar_url, verified';
const ITEM_COLS = 'id, product_name, quantity, unit, in_cart, category_emoji, category_name, unit_price, image_url, mercadona_product_id, store_product_id, store_key, note, created_at';

export const isPremium = (premiumUntil) => !!premiumUntil && new Date(premiumUntil).getTime() > Date.now();

/* ───────────── Cesta activa de este navegador ───────────── */

const activeKey = (uid) => `qf-cesta:${uid}`;
export const ACTIVE_EVENT = 'qf-cesta';

export function readActiveGroup(uid) {
  try {
    const v = JSON.parse(localStorage.getItem(activeKey(uid)) ?? 'null');
    return v && typeof v.groupId === 'string' ? v : null;
  } catch { return null; }
}

export function writeActiveGroup(uid, value) {
  try {
    if (value) localStorage.setItem(activeKey(uid), JSON.stringify(value));
    else localStorage.removeItem(activeKey(uid));
  } catch { /* sin almacenamiento: solo esta visita */ }
  window.dispatchEvent(new Event(ACTIVE_EVENT));
}

/* ───────────── Grupos ───────────── */

export async function fetchMyGroups(userId) {
  const { data, error } = await authClient()
    .from('groups')
    .select(`id, name, icon_emoji, created_by, created_at, group_members(user_id, joined_at, role, profiles(${MEMBER_COLS}))`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    icon: g.icon_emoji ?? null,
    createdBy: g.created_by,
    createdAt: g.created_at,
    joinedAt: (g.group_members ?? []).find((m) => m.user_id === userId)?.joined_at ?? null,
    members: (g.group_members ?? []).filter((m) => m.profiles).map((m) => ({ ...m.profiles, isAdmin: m.role === 'admin' })),
  }));
}

/** Las cestas que se pueden usar sin Plus: las 3 primeras por fecha de entrada. */
export function freeGroupIds(groups) {
  return new Set([...groups]
    .filter((g) => g.joinedAt)
    .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt) || a.id.localeCompare(b.id))
    .slice(0, FREE_GROUP_LIMIT)
    .map((g) => g.id));
}

export const groupIsLocked = (groups, groupId, premium) => !premium && !freeGroupIds(groups).has(groupId);

export class PlusRequiredError extends Error {
  constructor(reason) { super('QuéFalta Plus required'); this.name = 'PlusRequiredError'; this.reason = reason; }
}

/** Crea el grupo y su cesta. Sin Plus, como mucho FREE_GROUP_LIMIT grupos. */
export async function createGroupWeb({ name, icon, userId, groups, premium, requestKey = createGroupRequestKey(userId) }) {
  if (!premium && groups.length >= FREE_GROUP_LIMIT) throw new PlusRequiredError('groups');
  let groupId;
  try {
    groupId = await createGroup(name, requestKey);
  } catch (err) {
    // Gate del servidor (groups_enforce_limit) si el paywall está encendido allí.
    if (String(err?.message ?? '').includes('free_group_limit')) throw new PlusRequiredError('groups');
    throw err;
  }
  if (icon) {
    const { error } = await authClient().from('groups').update({ icon_emoji: icon }).eq('id', groupId);
    if (error) console.warn('No se pudo guardar el icono del grupo', error);
  }
  const listId = await ensureGroupList(groupId, name.trim(), userId);
  return { groupId, listId };
}

export { ensureGroupList };

/* ───────────── Cesta ───────────── */

const productId = (row) => (row.store_key === 'mercadona' ? row.mercadona_product_id : row.store_product_id) ?? null;

const toItem = (row) => ({
  rid: row.id,
  store: row.store_key ?? null,
  id: productId(row),
  name: row.product_name,
  qty: Number(row.quantity) || 1,
  unit: row.unit ?? 'ud',
  inCart: !!row.in_cart,
  price: row.unit_price != null ? Number(row.unit_price) : null,
  image: row.image_url ?? null,
  category: row.category_name ?? null,
  emoji: row.category_emoji ?? null,
  note: row.note ?? null,
});

export async function fetchListItems(listId) {
  const { data, error } = await authClient().from('list_items').select(ITEM_COLS).eq('list_id', listId).order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(toItem);
}

/** Aviso a los demás miembros (best-effort), como notifyCartItemAdded de la app. */
function notifyCartItem(listId, productName, count) {
  authClient().functions.invoke('send-push', { body: { event: 'cart_item', listId, productName, count } }).catch(() => {});
}

/**
 * Añade un producto a la cesta. `product`: { store, id, name, qty, price, image,
 * category }. Si ya está (mismo súper e id, sin marcar), suma las unidades.
 */
export async function addProductToList(listId, userId, product) {
  const supabase = authClient();
  const idCol = product.store === 'mercadona' ? 'mercadona_product_id' : 'store_product_id';
  const { data: existing, error: selErr } = await supabase
    .from('list_items').select('id, quantity')
    .eq('list_id', listId).eq('store_key', product.store).eq(idCol, String(product.id)).eq('in_cart', false)
    .limit(1).maybeSingle();
  if (selErr) throw selErr;
  if (existing) {
    const quantity = Number(existing.quantity) + (product.qty ?? 1);
    const { error } = await supabase.from('list_items').update({ quantity }).eq('id', existing.id);
    if (error) throw error;
    return existing.id;
  }
  const { data, error } = await supabase.from('list_items').insert({
    list_id: listId,
    product_name: product.name,
    quantity: product.qty ?? 1,
    unit: 'ud',
    store_key: product.store,
    mercadona_product_id: product.store === 'mercadona' ? String(product.id) : null,
    store_product_id: product.store === 'mercadona' ? null : String(product.id),
    unit_price: product.price ?? null,
    image_url: product.image ?? null,
    // Regla de la app: todo añadir-a-cesta lleva categoryName (lista por zonas).
    category_name: product.category ?? null,
    added_by: userId,
  }).select('id').single();
  if (error) throw error;
  notifyCartItem(listId, product.name, 1);
  return data.id;
}

export async function setItemQuantity(itemId, quantity) {
  const { error } = await authClient().from('list_items').update({ quantity }).eq('id', itemId);
  if (error) throw error;
}

export async function deleteItems(itemIds) {
  if (!itemIds.length) return;
  const { error } = await authClient().from('list_items').delete().in('id', itemIds);
  if (error) throw error;
}

export async function setItemsInCart(itemIds, inCart) {
  if (!itemIds.length) return;
  const ids = [...new Set(itemIds)];
  const { data, error } = await authClient().rpc('set_list_items_in_cart', { p_item_ids: ids, p_in_cart: inCart });
  if (error) throw error;
  if (Number(data) !== ids.length) throw new Error('Not all list items were updated');
}

/* ───────────── Historial ───────────── */

export async function fetchPurchases() {
  const { data, error } = await authClient()
    .from('purchases')
    .select('id, total, item_count, completed_at, group_id, groups(name, icon_emoji)')
    .order('completed_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((p) => ({
    id: p.id,
    groupId: p.group_id,
    groupName: p.groups?.name ?? null,
    groupIcon: p.groups?.icon_emoji ?? null,
    total: Number(p.total),
    itemCount: p.item_count,
    completedAt: p.completed_at,
  }));
}

export async function fetchPurchaseItems(purchaseId) {
  const { data, error } = await authClient()
    .from('purchase_items')
    .select('product_name, quantity, unit, category_emoji, category_name, mercadona_product_id, store_product_id, store_key, unit_price, image_url')
    .eq('purchase_id', purchaseId);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    store: r.store_key ?? null,
    id: productId(r),
    name: r.product_name,
    qty: Number(r.quantity) || 1,
    unit: r.unit ?? 'ud',
    price: r.unit_price != null ? Number(r.unit_price) : null,
    image: r.image_url ?? null,
    category: r.category_name ?? null,
    emoji: r.category_emoji ?? null,
  }));
}

/** Repetir compra: vuelve a meter sus productos en la cesta (app: addItemsToList). */
export async function repeatPurchase(listId, userId, items) {
  if (!items.length) return 0;
  const rows = items.map((it) => ({
    list_id: listId,
    product_name: it.name,
    quantity: it.qty,
    unit: it.unit ?? 'ud',
    category_emoji: it.emoji ?? null,
    category_name: it.category ?? null,
    store_key: it.store,
    mercadona_product_id: it.store === 'mercadona' ? it.id : null,
    store_product_id: it.store === 'mercadona' ? null : it.id,
    unit_price: it.price ?? null,
    image_url: it.image ?? null,
    added_by: userId,
  }));
  const { error } = await authClient().from('list_items').insert(rows);
  if (error) throw error;
  notifyCartItem(listId, items[0].name, items.length);
  return rows.length;
}
