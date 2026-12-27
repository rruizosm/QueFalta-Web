// Filtro de cadenas por zona de /supermercados/ y /ca/supermercats/. Con código
// postal (`qf-cp`) deja a la vista solo las cadenas de la zona —la misma regla
// que la portada—; sin él, todas. En el HTML van siempre todas.
import { storesForPostalCode } from '../data/comparadorZonas.js';

/**
 * @param {string} selector  Elementos con `data-store` (clave del comparador).
 * @param {HTMLElement} aviso  Línea «ves N de tu zona», oculta sin código postal.
 * @param {(n: number, cp: string) => string} texto
 */
export function filtrarPorZona(selector, aviso, texto) {
  const filas = document.querySelectorAll(selector);
  const aplicar = () => {
    let cp = '';
    try { cp = localStorage.getItem('qf-cp') ?? ''; } catch {}
    const zona = new Set(storesForPostalCode(cp).map((s) => s.key));
    filas.forEach((el) => { el.hidden = zona.size > 0 && !zona.has(el.dataset.store); });
    aviso.hidden = zona.size === 0;
    aviso.textContent = zona.size ? texto(zona.size, cp) : '';
  };
  aplicar();
  window.addEventListener('qf-cp', aplicar);
  window.addEventListener('storage', (e) => { if (e.key === 'qf-cp') aplicar(); });
}
