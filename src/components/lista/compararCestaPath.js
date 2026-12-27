// Dirección de la página que compara la lista de la compra con una cadena.
export const compararCestaPath = (store, lang = 'es') =>
  `${lang === 'ca' ? '/ca/comparar-cistella/' : '/comparar-cesta/'}${store ? `?super=${encodeURIComponent(store)}` : ''}`;
