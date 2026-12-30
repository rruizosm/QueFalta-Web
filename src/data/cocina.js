// Productos para el hogar: enlaces de afiliado de Amazon.es (tag quefalta-21).
// Reglas de Amazon Asociados: nada de precios copiados (sin PA-API) ni imágenes
// alojadas aquí; cada enlace lleva rel="sponsored nofollow noopener".
// ASIN elegidos el 2026-11-14 en Amazon.es: resultados orgánicos (no patrocinados)
// con buena nota y muchas reseñas. `img` (opcional) = URL de imagen que dé la API
// de Amazon (PA-API, disponible tras 3 ventas); sin ella se muestra el emoji.
// `cat` agrupa las tarjetas (ver CATEGORIAS). El orden importa: los 4 primeros
// salen en la portada, así que delante van los de más importe.
// Solo productos concretos (ASIN), nunca búsquedas; huecos por cubrir y cómo
// elegirlos: docs/AFILIADOS.md.

export const AMAZON_TAG = 'quefalta-21';

// Datos de la Creators API (scripts/amazon-cocina.mjs): imagen y enlace oficial por ASIN.
// Si un ASIN no está, se queda el emoji y el enlace construido a mano.
import AMAZON_DATA from './cocina-amazon.json';

export function amazonUrl(item) {
  if (item.url) return item.url; // detailPageURL de la API, sin tocar sus parámetros
  return `https://www.amazon.es/dp/${item.asin}?tag=${AMAZON_TAG}`;
}

export const CATEGORIAS = {
  conservar: { es: 'Conservar', ca: 'Conservar', tint: '#e8f1fb' },
  despensa: { es: 'Despensa', ca: 'Rebost', tint: '#fbf1e4' },
  cocinar: { es: 'Cocinar', ca: 'Cuinar', tint: '#fdeaea' },
  compra: { es: 'La compra', ca: 'La compra', tint: '#e9f6ee' },
  limpieza: { es: 'Limpieza', ca: 'Neteja', tint: '#f0ecfb' },
};

const COCINA_BASE = [
  { cat: 'cocinar', emoji: '🍳', asin: 'B0BPYX2TGJ', es: ['Freidora de aire 8 l', 'Cecotec Cecofry · menos aceite y menos gasto.'], ca: ['Fregidora d\'aire 8 l', 'Cecotec Cecofry · menys oli i menys despesa.'] },
  { cat: 'conservar', emoji: '🔒', asin: 'B0D9XSJCSL', es: ['Envasadora al vacío', 'Bonsenkitchen · aprovecha las ofertas grandes.'], ca: ['Envasadora al buit', 'Bonsenkitchen · aprofita les ofertes grans.'] },
  { cat: 'compra', emoji: '🧺', asin: 'B007WP2G3A', es: ['Carro de la compra plegable', 'Rolser Plegamatic · para la compra grande.'], ca: ['Carro de la compra plegable', 'Rolser Plegamatic · per a la compra gran.'] },
  { cat: 'conservar', emoji: '🥡', asin: 'B07V6JDHZZ', es: ['Tuppers de cristal herméticos', 'KICHLY · 9 recipientes para sobras y fiambrera.'], ca: ['Tuppers de vidre hermètics', 'KICHLY · 9 recipients per a sobres i carmanyola.'] },
  { cat: 'cocinar', emoji: '🍲', asin: 'B0B74BH2YF', es: ['Termo para comida 800 ml', 'Dreamhigh · el tupper caliente hasta mediodía.'], ca: ['Termo per a menjar 800 ml', 'Dreamhigh · el tupper calent fins al migdia.'] },
  { cat: 'despensa', emoji: '🧂', asin: 'B0CT3MP6VZ', es: ['Especiero con 24 botes', 'edihome · especias ordenadas y a la vista.'], ca: ['Espaiera amb 24 pots', 'edihome · espècies endreçades i a la vista.'] },
  { cat: 'despensa', emoji: '🫙', asin: 'B0F3CTF66V', es: ['Botes herméticos para despensa', 'GoMaihe · 24 tarros para pasta, arroz y legumbres.'], ca: ['Pots hermètics per al rebost', 'GoMaihe · 24 pots per a pasta, arròs i llegums.'] },
  { cat: 'despensa', emoji: '🍎', asin: 'B0FRS4H5CL', es: ['Frutero de 3 niveles', 'La fruta a la vista dura más.'], ca: ['Fruitera de 3 nivells', 'La fruita a la vista dura més.'] },
  { cat: 'cocinar', emoji: '⚖️', asin: 'B08NDVTN5C', es: ['Báscula de cocina digital', 'GRIFEMA · pesa raciones y compara el precio por kilo.'], ca: ['Bàscula de cuina digital', 'GRIFEMA · pesa racions i compara el preu per quilo.'] },
  { cat: 'conservar', emoji: '📦', asin: 'B06ZYC1R6L', es: ['Contenedores herméticos', 'Amazon Basics · 3 de 1,2 l, nevera y congelador.'], ca: ['Recipients hermètics', 'Amazon Basics · 3 d\'1,2 l, nevera i congelador.'] },
  { cat: 'conservar', emoji: '🧊', asin: 'B09HV438VV', es: ['Organizadores de nevera', 'TATAY · ves lo que tienes y tiras menos.'], ca: ['Organitzadors de nevera', 'TATAY · veus què tens i llences menys.'] },
  { cat: 'conservar', emoji: '❄️', asin: 'B096NYFX71', es: ['Bolsas de silicona para congelar', 'IDEATECH · reutilizables, adiós al plástico.'], ca: ['Bosses de silicona per congelar', 'IDEATECH · reutilitzables, adeu al plàstic.'] },
  { cat: 'cocinar', emoji: '🌡️', asin: 'B07WKKS4HB', es: ['Termómetro de cocina', 'DOQAUS · lectura en 3 segundos.'], ca: ['Termòmetre de cuina', 'DOQAUS · lectura en 3 segons.'] },
  { cat: 'despensa', emoji: '🍴', asin: 'B0FBKT9DV9', es: ['Organizador de cubiertos', 'Lifewit · cajón ordenado de un vistazo.'], ca: ['Organitzador de coberts', 'Lifewit · calaix endreçat d\'un cop d\'ull.'] },
  { cat: 'compra', emoji: '🛍️', asin: 'B0D3LTJ18F', es: ['Bolsas de la compra plegables', 'Pack de 3 · siempre en el bolso.'], ca: ['Bosses de la compra plegables', 'Pack de 3 · sempre a la bossa.'] },
  { cat: 'limpieza', emoji: '🧽', asin: 'B079P6FST4', es: ['Paños de cocina de microfibra', 'Brabantia · secan sin dejar pelusa.'], ca: ['Draps de cuina de microfibra', 'Brabantia · eixuguen sense deixar pelussa.'] },
];

// Imágenes de SiteStripe (Amazon Asociados → barra SiteStripe → «Imagen» → copiar la
// URL del <img src>). Se pegan en cocina-imagenes.json como { "ASIN": "https://…" }.
// Son las que Amazon permite enlazar sin PA-API; nunca se alojan aquí.
import IMAGENES from './cocina-imagenes.json';

export const COCINA = COCINA_BASE.map((it) => {
  const a = AMAZON_DATA.items?.[it.asin];
  const ref = it.asin;
  const img = a?.img ?? IMAGENES[ref] ?? it.img;
  return { ...it, ref, img, url: a?.url ?? it.url };
});

// Listas por intención: «lo que quiero conseguir» → productos de COCINA (por ASIN).
export const INTENCIONES = [
  {
    id: 'tirar-menos',
    refs: ['B06ZYC1R6L', 'B07V6JDHZZ', 'B09HV438VV', 'B096NYFX71'],
    es: ['Tirar menos comida', 'Lo que sobra de la comida o de la compra dura más si lo guardas bien y lo ves al abrir la nevera.'],
    ca: ['Llençar menys menjar', 'El que sobra del dinar o de la compra dura més si ho guardes bé i ho veus en obrir la nevera.'],
  },
  {
    id: 'formato-grande',
    refs: ['B0D9XSJCSL', 'B096NYFX71', 'B0F3CTF66V', 'B08NDVTN5C'],
    es: ['Aprovechar los formatos grandes', 'Si el formato grande sale más barato por kilo, necesitas poder conservarlo y racionarlo sin que se estropee.'],
    ca: ['Aprofitar els formats grans', 'Si el format gran surt més barat per quilo, cal poder conservar-lo i racionar-lo sense que es faci malbé.'],
  },
  {
    id: 'tupper-trabajo',
    refs: ['B07V6JDHZZ', 'B0B74BH2YF', 'B06ZYC1R6L'],
    es: ['Comer de tupper en el trabajo', 'Llevarte la comida de casa es de lo que más ahorra al mes. Solo hace falta que llegue bien y a buena temperatura.'],
    ca: ['Dinar de carmanyola a la feina', 'Portar-te el dinar de casa és de les coses que més estalvia al mes. Només cal que arribi bé i a bona temperatura.'],
  },
  {
    id: 'despensa-orden',
    refs: ['B0F3CTF66V', 'B0CT3MP6VZ', 'B0FBKT9DV9', 'B0FRS4H5CL'],
    es: ['Una despensa ordenada', 'Lo que ves, lo usas. Con la despensa a la vista dejas de comprar por duplicado lo que ya tenías.'],
    ca: ['Un rebost endreçat', 'El que veus, ho fas servir. Amb el rebost a la vista deixes de comprar per duplicat el que ja tenies.'],
  },
  {
    id: 'cocinar-menos-gasto',
    refs: ['B0BPYX2TGJ', 'B07WKKS4HB', 'B08NDVTN5C'],
    es: ['Cocinar gastando menos', 'Cocinar en casa sale más barato si aciertas con las raciones y los puntos de cocción, y gastas menos aceite.'],
    ca: ['Cuinar gastant menys', 'Cuinar a casa surt més barat si encertes les racions i els punts de cocció, i gastes menys oli.'],
  },
  {
    id: 'ir-compra',
    refs: ['B007WP2G3A', 'B0D3LTJ18F'],
    es: ['Ir a la compra y volver con todo', 'Para la compra grande de la semana, sin pagar bolsas y sin cargar con el peso en los brazos.'],
    ca: ['Anar a la compra i tornar-ho tot', 'Per a la compra gran de la setmana, sense pagar bosses i sense carregar el pes als braços.'],
  },
  {
    id: 'cocinar-semana',
    refs: ['B07V6JDHZZ', 'B0D9XSJCSL', 'B096NYFX71', 'B0B74BH2YF'],
    es: ['Cocinar una vez, comer toda la semana', 'Dedicar un rato del domingo a cocinar evita el pedido a domicilio y las compras de última hora, que son las que más encarecen la semana.'],
    ca: ['Cuinar un cop, menjar tota la setmana', 'Dedicar una estona del diumenge a cuinar evita la comanda a domicili i les compres d\'última hora, que són les que més encareixen la setmana.'],
  },
];

// Productos de una intención (en el orden definido, ignorando ASIN desconocidos).
export function productosDe(intencion) {
  return intencion.refs.map((r) => COCINA.find((it) => it.ref === r)).filter(Boolean);
}

export const COCINA_TEXT = {
  es: {
    eyebrow: 'Productos para el hogar',
    title: 'Productos que ayudan a ahorrar en la compra',
    lead: 'Utensilios para conservar mejor, ordenar la despensa y tirar menos comida. Productos concretos, elegidos por su valoración en Amazon.',
    cta: 'Ver en Amazon',
    all: 'Ver todos los productos para el hogar',
    allShort: 'Todos',
    count: (n) => `${n} productos`,
    badge: 'Enlaces de afiliado',
    disclosure: 'Como Afiliado de Amazon, QuéFalta obtiene ingresos por las compras adscritas que cumplen los requisitos.',
    href: '/cocina/',
  },
  ca: {
    eyebrow: 'Productes per a la llar',
    title: 'Productes que ajuden a estalviar en la compra',
    lead: 'Estris per conservar millor, endreçar el rebost i llençar menys menjar. Productes concrets, triats per la seva valoració a Amazon.',
    cta: 'Veure a Amazon',
    all: 'Veure tots els productes per a la llar',
    allShort: 'Tots',
    count: (n) => `${n} productes`,
    badge: 'Enllaços d\'afiliat',
    disclosure: 'Com a Afiliat d\'Amazon, QuéFalta obté ingressos per les compres adscrites que compleixen els requisits.',
    href: '/ca/cuina/',
  },
};
