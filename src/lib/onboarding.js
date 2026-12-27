// Alta de primera vez en la web: los MISMOS pasos, datos y llamadas a Supabase
// que el asistente de la app (MercaAppMobile/ONBOARDING.md y src/screens/onboarding).
// Una cuenta que lo completa aquí entra en la app sin volver a verlo, y al revés.
//
//   paso 1 (obligatorio) @usuario + código postal → username, region, postal_code
//   paso 2 (obligatorio) supermercados, mínimo uno → catalog_stores
//   paso 3 (opcional)    foto → bucket avatars/<uid>/avatar.jpg
//   paso 4 (opcional)    amigos → friendships + aviso send-push
//   paso 5 (opcional)    primer grupo → RPC create_group_with_owner + su cesta
//   fin                  RPC complete_onboarding (valida y sella onboarded_at)
//
// profiles.onboarding_step (0–5) guarda el siguiente paso para poder reanudar.
import { authClient } from './auth.js';
import { STORE_BY_KEY, STORE_REGIONS, regionFromPostalCode, bmReferencePostalCode } from '../data/comparadorZonas.js';

export const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
export const GROUP_NAME_MAX = 40;
export const TOTAL_STEPS = 5;

// Orden de la app (constants/stores.ts) con Lidl justo detrás de Mercadona,
// como en su cuadrícula del onboarding. Hiperber no está en la app.
const APP_STORE_ORDER = [
  'mercadona', 'lidl', 'esclat', 'carrefour', 'bonarea', 'consum', 'dia', 'sorli', 'eroski',
  'caprabo', 'condis', 'ametller', 'aldi', 'bm', 'eljamon', 'hiperdino', 'alcampo',
  'plusfresc', 'gadis', 'froiz', 'ahorramas',
];
// Orden canónico con el que la app guarda catalog_stores.
const CATALOG_STORE_KEYS = [
  'mercadona', 'esclat', 'carrefour', 'bonarea', 'consum', 'dia', 'sorli', 'eroski', 'caprabo',
  'condis', 'ametller', 'aldi', 'lidl', 'bm', 'eljamon', 'hiperdino', 'alcampo', 'plusfresc',
  'gadis', 'froiz', 'ahorramas',
];

export { regionFromPostalCode };

/** Súpers que la app ofrece para ese CP (mismo filtro que storeInRegion). */
export function storesForOnboarding(region, postalCode) {
  return APP_STORE_ORDER.filter((key) => {
    if (key === 'bm' && !(postalCode && bmReferencePostalCode(postalCode))) return false;
    if (!region || region === 'ES') return true;
    const regions = STORE_REGIONS[key];
    return regions == null || regions.includes(region);
  }).map((key) => STORE_BY_KEY[key]).filter(Boolean);
}

export const sortCatalogStores = (keys) => CATALOG_STORE_KEYS.filter((k) => keys.includes(k));

const PROFILE_COLUMNS = 'id, name, initials, color, username, avatar_url, avatar_friends_only, catalog_stores, region, postal_code, lidl_store_id, onboarded_at, onboarding_step';

export async function fetchProfile(userId) {
  const { data, error } = await authClient().from('profiles').select(PROFILE_COLUMNS).eq('id', userId).single();
  if (error) throw error;
  return data;
}

/** null si no hay sesión; si la hay, el perfil (con onboarded_at). */
export async function sessionProfile() {
  const { data } = await authClient().auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  return { user, profile: await fetchProfile(user.id) };
}

export async function updateProfile(userId, fields) {
  const { error } = await authClient().from('profiles').update(fields).eq('id', userId).select('id').single();
  if (error) throw error;
}

export async function isUsernameAvailable(username) {
  const { data, error } = await authClient().rpc('username_available', { uname: username });
  if (error) throw error;
  return data === true;
}

/** Recorta al centro en cuadrado y reduce a 512 px JPEG, como la app (≈50–100 KB). */
export async function resizeAvatar(file) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(512, side);
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  canvas.getContext('2d').drawImage(
    bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size,
  );
  bitmap.close?.();
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo preparar la foto'))), 'image/jpeg', 0.8,
  ));
}

/** Sube la foto y devuelve la URL que guarda la app en avatar_url. */
export async function uploadAvatar(userId, blob, friendsOnly = false) {
  const supabase = authClient();
  const bucket = friendsOnly ? 'avatars-private' : 'avatars';
  const path = `${userId}/avatar.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
  if (error) throw error;
  if (friendsOnly) return `private:${path}?v=${Date.now()}`;
  return `${supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
}

export async function searchUsersByUsername(query, signal) {
  const q = query.trim().toLowerCase().replace(/^@/, '');
  if (q.length < 2) return [];
  let request = authClient()
    .from('profiles')
    .select('id, name, username, initials, color, avatar_url, verified')
    .eq('discoverable', true)
    .ilike('username', `${q}%`)
    .limit(15);
  if (signal) request = request.abortSignal(signal);
  const { data, error } = await request;
  if (error) throw error;
  return data ?? [];
}

export async function sendFriendRequest(addresseeId, requesterId) {
  const supabase = authClient();
  const { data, error } = await supabase
    .from('friendships')
    .insert({ requester_id: requesterId, addressee_id: addresseeId })
    .select('id')
    .single();
  if (error) throw error;
  // Aviso push al destinatario: best-effort, como en la app.
  try {
    await supabase.functions.invoke('send-push', { body: { event: 'friend_request', friendshipId: data.id, addresseeId } });
  } catch { /* la solicitud ya está guardada */ }
}

export const createGroupRequestKey = (userId) => `${userId}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2)}`;

/** Grupo + membresía en una transacción; la clave evita duplicarlo al reintentar. */
export async function createGroup(name, requestKey) {
  const { data, error } = await authClient().rpc('create_group_with_owner', { group_name: name.trim(), request_key: requestKey });
  if (error) throw error;
  if (typeof data !== 'string') throw new Error('Invalid group creation response');
  return data;
}

/** La cesta del grupo (en la app, activateCart → getOrCreateGroupList). */
export async function ensureGroupList(groupId, groupName, userId) {
  const supabase = authClient();
  const { data: existing, error: selErr } = await supabase
    .from('shopping_lists').select('id').eq('group_id', groupId)
    .order('created_at', { ascending: true }).limit(1).maybeSingle();
  if (selErr) throw selErr;
  if (existing) return existing.id;
  const { data, error } = await supabase
    .from('shopping_lists')
    .insert({ name: `Cesta de ${groupName}`, group_id: groupId, created_by: userId })
    .select('id').single();
  if (error) throw error;
  return data.id;
}

export async function completeOnboarding() {
  const { data, error } = await authClient().rpc('complete_onboarding');
  if (error) throw error;
  if (typeof data !== 'string') throw new Error('Invalid onboarding completion response');
  return data;
}
