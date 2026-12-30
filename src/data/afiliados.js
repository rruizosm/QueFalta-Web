// Afiliación: textos legales y enlaces de Carrefour (Awin) por superficie.
// Guía para rellenar y comprobar los enlaces: docs/AFILIADOS.md.
// Comprobación: npm run afiliados:check
//
// La afiliación no toca nunca precios, orden ni ganador del comparador: aquí
// solo se decide a dónde lleva un botón y qué aviso lo acompaña.

/* ───────────────────────────── Textos ───────────────────────────── */

/** Independencia y afiliación. Es el único texto sobre esto en toda la web. */
export const AVISO_AFILIACION = {
  es: 'QuéFalta es un comparador independiente: no pertenecemos a ningún supermercado. Algunos enlaces son de afiliado (Carrefour, a través de Awin, y Amazon) y podemos recibir una comisión, sin que cambie tu precio ni el orden de los resultados.',
  ca: "QuéFalta és un comparador independent: no pertanyem a cap supermercat. Alguns enllaços són d'afiliat (Carrefour, a través d'Awin, i Amazon) i podem rebre una comissió, sense que canviï el teu preu ni l'ordre dels resultats.",
};

/** Aviso corto, junto a cada botón de Carrefour. */
export const AVISO_CARREFOUR = {
  es: 'Enlace de afiliado: si compras, QuéFalta puede recibir una comisión de Carrefour. No cambia tu precio.',
  ca: "Enllaç d'afiliat: si compres, QuéFalta pot rebre una comissió de Carrefour. No canvia el teu preu.",
};

/* ───────────────────── Enlaces de Awin por superficie ───────────────────── */

// TODO (Rubén): pegar cada enlace TAL CUAL sale del Link Builder de Awin
// (Awin → Herramientas → Link Builder; anunciante Carrefour, 25399), poniendo en
// «Click Ref» la misma clave de la izquierda. No escribirlos ni editarlos a mano:
// lo prohíben las condiciones del programa. Pegar el largo (www.awin1.com/cread.php…),
// no el corto (tidd.ly): en el corto no se puede comprobar el clickref.
//
// Vacío ('') = la superficie no enseña el botón. Un enlace que no sea de Carrefour
// o lleve otro clickref hace fallar el build (ver validarEnlaces).
export const AWIN_LINKS = {
  // Botón «Comprar esta lista en Carrefour» (panel de la lista y /comparar-cesta/).
  'lista-cesta': 'https://www.awin1.com/cread.php?awinmid=25399&awinaffid=3183584&clickref=lista-cesta&ued=https%3A%2F%2Fwww.carrefour.es%2Fsupermercado',
  // Texto «Completa la compra online en Carrefour» de la ficha. Sin enlace sale
  // igual, como texto. El botón «Ver en Carrefour» usa el enlace del feed.
  'ficha-producto': 'https://www.awin1.com/cread.php?awinmid=25399&awinaffid=3183584&clickref=ficha-producto&ued=https%3A%2F%2Fwww.carrefour.es%2Fsupermercado',
  // Artículo permanente /noticias/consejos-de-compra/compra-semanal-carrefour/.
  'blog-compra-semanal': 'https://www.awin1.com/cread.php?awinmid=25399&awinaffid=3183584&clickref=blog-compra-semanal&ued=https%3A%2F%2Fwww.carrefour.es%2Fsupermercado',
  // Promoción Días ON (hasta el 31-12-2026). Mientras esté vacío, el artículo usa
  // el urlTracking que dio la API de Awin, sin tocar.
  'blog-dias-on': '',
  // /carrefour/, el destino del enlace del perfil en redes.
  'perfil-social': 'https://www.awin1.com/cread.php?awinmid=25399&awinaffid=3183584&clickref=perfil-social&ued=https%3A%2F%2Fwww.carrefour.es%2Fsupermercado',
  // Una campaña propia de /carrefour/?c=<nombre> se añade así:
  //   'perfil-social-<nombre>': '',
};

// TODO (Rubén): cupón que se anuncia en /carrefour/. Copiar los datos de la promoción
// en Awin (Awin → Anunciantes → Carrefour → Ofertas/cupones) y poner `verificado: true` solo
// después de comprobar en Carrefour que el código funciona. Con `verificado: false`,
// o fuera de fechas, la página no lo menciona. Ejemplo de forma (no son datos reales):
//   { codigo: 'CODIGO', titulo: 'Qué descuenta', condiciones: ['Pedido mínimo…', 'No incluye…'],
//     inicio: '2027-01-01T00:00:00+01:00', fin: '2027-01-16T23:59:59+01:00', verificado: false }
export const CUPON_CARREFOUR = null;

const PUBLISHER = '3183584';
const CARREFOUR = '25399';

/** null si el enlace vale para esa superficie; si no, el motivo. */
export function errorDeEnlace(superficie, href) {
  let url;
  try { url = new URL(href); } catch { return 'no es una URL'; }
  if (url.protocol !== 'https:' || url.hostname !== 'www.awin1.com' || url.pathname !== '/cread.php') return 'no es un enlace largo de Awin (https://www.awin1.com/cread.php?…)';
  if (url.searchParams.get('awinmid') !== CARREFOUR) return `awinmid no es ${CARREFOUR} (Carrefour)`;
  if (url.searchParams.get('awinaffid') !== PUBLISHER) return `awinaffid no es ${PUBLISHER} (QuéFalta)`;
  if (url.searchParams.get('clickref') !== superficie) return `el clickref tiene que ser «${superficie}»`;
  return null;
}

/** Enlace de Carrefour de una superficie, o null si falta o no vale. */
export function awinLink(superficie) {
  const href = AWIN_LINKS[superficie];
  return href && !errorDeEnlace(superficie, href) ? href : null;
}

/** Para el build: lanza un error si hay un enlace mal pegado. */
export function validarEnlaces(links = AWIN_LINKS) {
  const malos = Object.entries(links)
    .filter(([, href]) => href)
    .map(([k, href]) => [k, errorDeEnlace(k, href)])
    .filter(([, error]) => error);
  if (malos.length) throw new Error(`src/data/afiliados.js: ${malos.map(([k, e]) => `${k}: ${e}`).join('; ')}`);
}
