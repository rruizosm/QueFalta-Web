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
    "titulo": "Ahorramas en Talavera: dónde está la nueva tienda y qué ofrece",
    "entradilla": "El nuevo Ahorramas de avenida de Portugal, 44–46, suma seis mostradores de frescos. Consulta horario, servicios y productos para la compra de Navidad.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/economia-explicada/ahorramas-talavera-avenida-portugal-navidad/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Galets y caldo en Bonpreu i Esclat: qué ofertas compensan hasta el 14 de diciembre",
    "entradilla": "Comparamos el precio por kilo de los galets de Bonpreu y El Pavo y explicamos cómo funciona el lote de caldo de 4,99 €.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/economia-explicada/bonpreu-esclat-galets-caldo-diciembre/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Ofertas de Consum en diciembre: qué se descuenta hoy y qué va al cheque",
    "entradilla": "Cuatro productos del catálogo de Consum para distinguir el ahorro inmediato del saldo del Cheque Regalo y comprobar cuándo termina cada oferta.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/economia-explicada/consum-catalogo-diciembre-descuento-cheque-regalo/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Guía",
    "titulo": "Sobras de Navidad: cómo guardarlas, congelarlas y recalentarlas",
    "entradilla": "Cuándo refrigerar las sobras de la cena, qué hacer si han estado dos horas fuera y cómo guardar porciones sin volver a calentar toda la fuente.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/economia-explicada/guardar-sobras-cena-navidad/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Guía",
    "titulo": "Alérgenos en la compra de Navidad: cómo leer etiquetas y fichas online",
    "entradilla": "Qué significan los ingredientes destacados y el aviso «puede contener», y dónde pedir información si compras en un mostrador o por internet.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/economia-explicada/alergenos-etiquetas-compra-navidad/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "HiperDino lanza su campaña de Navidad en Canarias: cómo consultar las ofertas de tu isla",
    "entradilla": "HiperDino Navidad: seis productos del folleto del 4 al 17 de diciembre, precios, condiciones de pescadería y enlaces a catálogo y tiendas.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/economia-explicada/hiperdino-navidad-2026-ofertas-canarias/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Troncos de Navidad de Aldi a 5,99 €: oferta del 7 al 13 de diciembre",
    "entradilla": "Troncos Special de Aldi a 5,99 € por 500 g del 7 al 13 de diciembre en Península: variedades, otros postres, coste por porción y tiendas.",
    "actualizado": "2026-12-06",
    "minutos": 3,
    "href": "/noticias/economia-explicada/aldi-troncos-navidad-diciembre-2026-precio/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "El Lidl de Villanueva de la Serena se traslada al Parque Comercial Ribera del Guadiana",
    "entradilla": "Lidl traslada su tienda de Villanueva de la Serena al Parque Comercial Ribera del Guadiana. Consulta la nueva dirección y el horario habitual.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/economia-explicada/lidl-villanueva-serena-traslado-ribera-guadiana/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Guía",
    "titulo": "Ofertas de Dia: cómo distinguir el precio del folleto, el cupón y el coste del envío",
    "entradilla": "Consulta el folleto de tu tienda Dia y distingue entre precio rebajado, cupón del Club y coste final del pedido online.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/economia-explicada/dia-folleto-cupon-envio-comparar-precio/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Guía",
    "titulo": "Cómo llevar los congelados del supermercado a casa sin romper la cadena de frío",
    "entradilla": "Cómo transportar los congelados del súper, qué hacer al llegar a casa y cómo descongelarlos con las recomendaciones de AESAN.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/economia-explicada/congelados-supermercado-casa-cadena-frio/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Aldi abre en Zaragoza y Adeje: dónde están las nuevas tiendas",
    "entradilla": "Aldi suma dos supermercados en Parque Venecia (Zaragoza) y Playa Paraíso (Adeje). Consulta las direcciones y cómo comprobar el horario.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/economia-explicada/aldi-nuevas-tiendas-zaragoza-adeje-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Charter de Valderrobres: ofertas de Navidad hasta el 16 de diciembre",
    "entradilla": "Consulta los precios de panettone, polvorones y turrón del folleto del Charter de Valderrobres, válidos hasta el 16 de diciembre de 2026.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/economia-explicada/charter-valderrobres-ofertas-navidad-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Encargos de Navidad en Eroski: qué se puede reservar y cómo recogerlo",
    "entradilla": "Eroski ofrece encargos de Navidad para recoger en tienda. Consulta qué productos incluye y qué confirmar antes de reservar.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/economia-explicada/eroski-encargos-navidad-2026-recogida-tienda/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Mercadona online: cómo reservar el reparto de Navidad con antelación",
    "entradilla": "Mercadona permite pedir con hasta 10 días de antelación. Comprueba qué fechas y tramos de reparto admite la compra online en tu código postal.",
    "actualizado": "2026-12-06",
    "minutos": 3,
    "href": "/noticias/economia-explicada/mercadona-pedido-online-adelantar-navidad/"
  },
  {
    "seccion": "Cesta y precios",
    "tipo": "Guía",
    "titulo": "Peso neto y peso escurrido: cómo comparar el precio de las conservas",
    "entradilla": "Aprende a distinguir peso neto y peso escurrido y recalcula el precio por kilo de aceitunas y otras conservas con un ejemplo sencillo.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/economia-explicada/peso-neto-escurrido-comparar-precios-conservas/"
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
