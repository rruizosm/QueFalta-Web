// blog.js — contenido de la portada del blog (/noticias/).
//
// BORRADOR: la portada aún no tiene los datos reales del índice de la cesta.
// Mientras BLOG_DRAFT sea true, el blog sale con noindex y las cifras de la
// portada son marcadores ('X,X %'). Los artículos de «Economía explicada»
// ya existen (src/content/economia/) y leen datos reales del INE y del BCE.
// Al publicar: rellenar las cifras de la portada y pasar BLOG_DRAFT a false.
export const BLOG_DRAFT = false;

// Últimas noticias de la portada, en este orden (rejilla de 4 columnas): la
// portada enseña solo las 4 primeras. La guía va fija la primera y después las
// comparativas de la más nueva a la más antigua (las nuevas, en el 2.º hueco). Sin `href` el
// hueco sale como «Muy pronto». Para publicar uno: rellenar href, minutos y fecha.
export const NOTICIAS = [
  {
    seccion: 'Cesta y precios',
    tipo: 'Guía',
    titulo: '¿Cómo ahorrar en la cesta de la compra?',
    entradilla: 'Lo que de verdad funciona, comprobado con los precios reales de 21 supermercados.',
    actualizado: '2026-11-26',
    minutos: 8,
    href: '/noticias/economia-explicada/como-ahorrar-en-la-compra/',
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Lidl anuncia la apertura de Ordes para el 4 de diciembre",
    "entradilla": "Lidl prevé abrir en Ordes el 4 de diciembre. Consulta la dirección, el horario anunciado y las otras aperturas previstas para este mes.",
    "actualizado": "2026-12-04",
    "minutos": 3,
    "href": "/noticias/economia-explicada/lidl-ordes-apertura-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Carrefour Navidad 2026: platos listos y qué mirar al comprar",
    "entradilla": "Carrefour presenta su campaña de Navidad 2026 con más platos listos para cocinar. Consulta qué cambia y qué revisar antes de comprar.",
    "actualizado": "2026-12-04",
    "minutos": 3,
    "href": "/noticias/economia-explicada/carrefour-navidad-2026-promociones-platos-preparados/"
  },
  {
    "seccion": "Cesta y precios",
    "tipo": "Noticia",
    "titulo": "Aldi y su bajada del 0,2 %: qué significa para tu compra",
    "entradilla": "Aldi comunica una bajada interanual del 0,2 % en su surtido sin frescos. Qué mide el dato y cómo comparar su gama navideña.",
    "actualizado": "2026-12-04",
    "minutos": 3,
    "href": "/noticias/economia-explicada/aldi-precios-noviembre-2026-sin-frescos/"
  },
  {
    "seccion": "Economía",
    "tipo": "Noticia",
    "titulo": "El IPC adelantado baja al 4,1 %: ¿se abarata la compra?",
    "entradilla": "El IPC adelantado de noviembre de 2026 baja al 4,1 % interanual. Qué explica el dato provisional y por qué no equivale a una rebaja de la cesta.",
    "actualizado": "2026-12-04",
    "minutos": 3,
    "href": "/noticias/economia-explicada/ipc-noviembre-2026-precio-compra-supermercado/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Guía",
    "titulo": "Segunda unidad al 70 %: cómo calcular si compensa",
    "entradilla": "Aprende a calcular el descuento real de una segunda unidad al 70 % y a comparar ofertas por kilo, litro y desembolso final.",
    "actualizado": "2026-12-04",
    "minutos": 5,
    "href": "/noticias/economia-explicada/segunda-unidad-70-descuento-supermercado/"
  },

  {
    seccion: 'Navidad',
    tipo: 'Análisis',
    titulo: 'Los mejores panettones de supermercado de 2026',
    entradilla: 'Qué lleva cada panettone por dentro (mantequilla o margarina) y cuánto cuesta el kilo en Mercadona, Dia, Carrefour, Eroski y más.',
    actualizado: '2026-12-03',
    minutos: 7,
    href: '/noticias/economia-explicada/mejores-panettones-supermercado/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el turrón de chocolate crujiente?',
    entradilla: 'El turrón de chocolate crujiente más barato por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-03',
    minutos: 4,
    href: '/noticias/economia-explicada/donde-comprar-turron-chocolate-mas-barato/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde están más baratos los langostinos cocidos?',
    entradilla: 'Los langostinos cocidos más baratos por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-03',
    minutos: 5,
    href: '/noticias/economia-explicada/donde-comprar-langostinos-mas-baratos/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el cava?',
    entradilla: 'El cava brut y el semiseco más baratos por litro de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-03',
    minutos: 5,
    href: '/noticias/economia-explicada/donde-comprar-cava-mas-barato/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde están más baratos los polvorones?',
    entradilla: 'Los polvorones de almendra más baratos por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-02',
    minutos: 4,
    href: '/noticias/economia-explicada/donde-comprar-polvorones-mas-baratos/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el mazapán?',
    entradilla: 'Las figuritas de mazapán más baratas por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-02',
    minutos: 4,
    href: '/noticias/economia-explicada/donde-comprar-mazapan-mas-barato/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el turrón?',
    entradilla: 'El turrón blando y el duro más baratos por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-02',
    minutos: 5,
    href: '/noticias/economia-explicada/donde-comprar-turron-mas-barato/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el panettone?',
    entradilla: 'El panettone más barato por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-02',
    minutos: 4,
    href: '/noticias/economia-explicada/donde-comprar-panettone-mas-barato/',
  },
];

// Explicadores destacados en la portada (ids de src/content/economia/). El
// resto se listan en /noticias/economia-explicada/.
export const EXPLICADORES_PORTADA = ['que-es-el-ipc', 'que-es-la-inflacion', 'interes-compuesto', 'tae-y-tin'];
