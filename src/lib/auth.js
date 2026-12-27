// Login de la web: el mismo Supabase Auth que la app (Google y Apple), así una
// cuenta sirve en los dos sitios. Flujo PKCE como en la app (AuthContext.tsx):
// Supabase vuelve a /login/?code=… y se canjea SOLO el code.
//
// supabase-js solo se descarga en /login/ (es la única página que importa este
// módulo). El resto de páginas
// miran si hay sesión leyendo AUTH_STORAGE_KEY de localStorage, sin librería.
import { createClient } from '@supabase/supabase-js';

export const AUTH_STORAGE_KEY = 'qf-auth';

// Apple en la web necesita en Supabase (Auth → Providers → Apple) un Services ID
// y la clave secreta; la app usa el flujo nativo y no los necesita. Hasta
// configurarlo, Supabase responde 400 «missing OAuth secret»: con false el botón
// avisa en la página en vez de mandar al usuario a ese error.
export const APPLE_WEB_ENABLED = true;

let client = null;

export function authClient() {
  if (!client) {
    client = createClient(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY, {
      auth: {
        flowType: 'pkce',
        storageKey: AUTH_STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: true,
        // El code lo canjeamos a mano en /login/ para controlar errores y la vuelta.
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

/** Vuelta tras el login: solo rutas internas, nunca otra web (open redirect). */
export function safeNext(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\') || raw.startsWith('/login')) return '/';
  return raw;
}

/** Google y Apple van por OAuth web: el navegador sale a Supabase y vuelve a /login/. */
export async function signInWith(provider, next) {
  if (provider === 'apple' && !APPLE_WEB_ENABLED) throw new Error('apple-web-disabled');
  const redirectTo = new URL('/login/', window.location.origin);
  if (next && next !== '/') redirectTo.searchParams.set('next', next);
  const { error } = await authClient().auth.signInWithOAuth({
    provider,
    options: { redirectTo: redirectTo.toString() },
  });
  if (error) throw error;
}

export async function exchangeCode(code) {
  const { error } = await authClient().auth.exchangeCodeForSession(code);
  if (error) throw error;
}

export async function currentUser() {
  const { data } = await authClient().auth.getSession();
  return data.session?.user ?? null;
}

/** Copia local de la cesta del grupo (lib/listaRemota.js): es de la cuenta, no del navegador. */
export function forgetAccountData() {
  try {
    if (localStorage.getItem('qf-lista-remota')) localStorage.removeItem('qf-lista');
    ['qf-lista-remota', 'qf-lista-borrados'].forEach((k) => localStorage.removeItem(k));
  } catch { /* nada que borrar */ }
}

export async function signOut(scope = 'local') {
  await authClient().auth.signOut({ scope });
  forgetAccountData();
  window.dispatchEvent(new CustomEvent('qf-auth', { detail: null }));
}

/** Nombre y foto para la cabecera, tal como los guarda Supabase al registrarse. */
export function userSummary(user) {
  if (!user) return null;
  const m = user.user_metadata ?? {};
  const name = m.full_name || m.name || (user.email ? user.email.split('@')[0] : '');
  return { name, email: user.email ?? '', avatar: m.avatar_url || m.picture || '' };
}
