// Eventos propios de Google Analytics 4. window.qfTrack lo define
// CookieConsent.astro (respeta el modo de consentimiento y espera al config).
// En páginas sin CookieConsent (/join/) no hace nada.
export function track(name, params = {}) {
  try {
    if (typeof window !== 'undefined' && typeof window.qfTrack === 'function') window.qfTrack(name, params);
  } catch { /* noop */ }
}
