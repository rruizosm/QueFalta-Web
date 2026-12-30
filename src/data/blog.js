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
    href: '/noticias/consejos-de-compra/como-ahorrar-en-la-compra/',
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Alerta en molinillos de pimienta de Eroski y Consum: qué lotes son",
    "entradilla": "La AESAN avisa de posibles semillas tóxicas en molinillos de pimientas de Eroski, Consum, Chiquilín y otras marcas. Lista de lotes y qué hacer si tienes uno.",
    "actualizado": "2026-12-30",
    "minutos": 4,
    "href": "/noticias/supermercados/aesan-alerta-molinillos-pimienta-eroski-consum-diciembre-2026/"
  },
  {
    "seccion": "Economía",
    "tipo": "Noticia",
    "titulo": "El IPC baja al 3,5 % en diciembre: qué cambia en la compra",
    "entradilla": "El INE adelanta un IPC del 3,5 % en diciembre de 2026, cinco décimas menos que en noviembre. Por qué baja, qué falta por saber de los alimentos y precios.",
    "actualizado": "2026-12-30",
    "minutos": 3,
    "href": "/noticias/economia-explicada/ipc-diciembre-2026-adelantado-precio-compra/"
  },
  {
    "seccion": "Economía",
    "tipo": "Noticia",
    "titulo": "La tarifa regulada del gas sube en enero: cuánto pagarás de más",
    "entradilla": "El BOE fija la TUR de gas natural desde el 1 de enero de 2027: el kWh sube un 10,3 % en la TUR.1 y un 10,7 % en la TUR.2. Ejemplos en euros y deuda pendiente.",
    "actualizado": "2026-12-30",
    "minutos": 4,
    "href": "/noticias/economia-explicada/tarifa-gas-tur-enero-2027-precio-boe/"
  },
  {
    "seccion": "Consejos de compra",
    "tipo": "Guía",
    "titulo": "Compra semanal en Carrefour: la lista que sí compensa",
    "entradilla": "Qué básicos salen a cuenta en Carrefour y cuáles son más baratos en otra cadena, con los precios de esta semana.",
    "actualizado": "2026-12-30",
    "minutos": 4,
    "href": "/noticias/consejos-de-compra/compra-semanal-carrefour/"
  },
  {
    seccion: 'Navidad',
    tipo: 'Guía',
    titulo: 'Qué hacer con las sobras de Navidad: 15 ideas, plato a plato',
    entradilla: 'Ideas para aprovechar lo que sobra de las fiestas: asado, marisco, embutido, turrón, polvorones, roscón, pan y cava.',
    actualizado: '2026-12-27',
    minutos: 6,
    href: '/noticias/consejos-de-compra/que-hacer-con-las-sobras-de-navidad/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: 'El mejor roscón de supermercado de 2026 y el más barato',
    entradilla: 'Qué roscón sale mejor en el análisis de la OCU de 2026 y cuál es el más barato por kilo en cada cadena.',
    actualizado: '2026-12-27',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/mejor-roscon-de-reyes-supermercado-2026/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Guía',
    titulo: '¿Por qué se come roscón de Reyes? Historia, haba y precios',
    entradilla: 'De dónde viene el roscón, qué significan el haba y la sorpresa, y cuánto cuesta este año en cada supermercado.',
    actualizado: '2026-12-27',
    minutos: 5,
    href: '/noticias/consejos-de-compra/historia-roscon-de-reyes/',
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Aldi en Nochevieja: uvas a 1,95 € y cava a 3,99 € desde el 28",
    "entradilla": "Folleto de Aldi del 28 de diciembre al 3 de enero: uvas a 1,95 €, langostino cocido a 3,49 €, bacalao, cava y roscones, con precio por kilo y fechas.",
    "actualizado": "2026-12-27",
    "minutos": 4,
    "href": "/noticias/supermercados/aldi-folleto-nochevieja-28-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Semillas tóxicas en pimienta: marcas del súper y lotes afectados",
    "entradilla": "La AESAN amplía la alerta por semillas tóxicas en mezclas con pimienta rosa: productos de Carrefour, Dia, Bonpreu y otras marcas, y cómo mirar el lote.",
    "actualizado": "2026-12-30",
    "minutos": 4,
    "href": "/noticias/supermercados/aesan-alerta-pimienta-rosa-semillas-toxicas-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Dia abre en Badajoz y Dos Hermanas con un 25 % en fruta y pan",
    "entradilla": "Dia estrena tiendas en Badajoz y Dos Hermanas: dirección, horario de 9:00 a 21:30, descuentos del 25 % en fruta y panadería y precios de su pan y bollería.",
    "actualizado": "2026-12-24",
    "minutos": 3,
    "href": "/noticias/supermercados/dia-badajoz-dos-hermanas-apertura-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "bonÀrea abre en La Jonquera y Pina de Ebro y estrena tienda en Balmes",
    "entradilla": "bonÀrea abre en La Jonquera y Pina de Ebro, se muda en Cornellà y estrena en Balmes, 163, una tienda con platos cocinados y mesas. Direcciones y precios.",
    "actualizado": "2026-12-24",
    "minutos": 3,
    "href": "/noticias/supermercados/bonarea-balmes-jonquera-pina-ebro-cornella-aperturas-diciembre-2026/"
  },
  {
    "seccion": "Economía",
    "tipo": "Noticia",
    "titulo": "Gasolina en enero: la rebaja cae a 15 céntimos; el diésel, 20",
    "entradilla": "El BOE prorroga la rebaja de los carburantes hasta el 31 de enero de 2027: 20 céntimos en el diésel y 15 en la gasolina. Qué cambia y también el bono social.",
    "actualizado": "2026-12-22",
    "minutos": 3,
    "href": "/noticias/economia-explicada/rebaja-carburantes-enero-2027-gasolina-diesel/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Caprabo abre en El Prat de Llobregat: horario de 8 a 23 h",
    "entradilla": "Nueva franquicia Caprabo en la Carretera Marina, 13, de El Prat: abre todos los días de 8:00 a 23:00 y tiene reparto a domicilio. Precios de la compra básica.",
    "actualizado": "2026-12-22",
    "minutos": 3,
    "href": "/noticias/supermercados/caprabo-prat-llobregat-apertura-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Horario de Froiz en Nochebuena y Nochevieja 2026: cierra a las 19:00",
    "entradilla": "Froiz cerrará a las 19:00 el 24 y el 31 de diciembre (a las 18:00 en Toledo y Talavera). Qué tiendas abren los domingos 20 y 27 y precios de Navidad.",
    "actualizado": "2026-12-20",
    "minutos": 4,
    "href": "/noticias/supermercados/froiz-horario-nochebuena-nochevieja-2026/"
  },
  {
    "seccion": "Economía",
    "tipo": "Noticia",
    "titulo": "El Banco de España rebaja la inflación prevista: 3,1 % en 2027",
    "entradilla": "El Banco de España prevé un IPC medio del 3,6 % en 2026 y del 3,1 % en 2027, menos que en octubre. Qué mide la previsión y qué dice de lo que cuesta la compra.",
    "actualizado": "2026-12-20",
    "minutos": 4,
    "href": "/noticias/economia-explicada/banco-espana-proyecciones-inflacion-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Consum abre en Paterna un centro para sus pedidos online de Valencia",
    "entradilla": "Consum prepara ya en Paterna los pedidos online de Valencia y su área metropolitana: hasta 2.000 al día, antes repartidos en 23 tiendas. Qué cambia y precios.",
    "actualizado": "2026-12-19",
    "minutos": 3,
    "href": "/noticias/supermercados/consum-nido-paterna-pedidos-online-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Consum abre su primer supermercado en Balaguer: horario y precios",
    "entradilla": "Consum abrió el 17 de diciembre su primera tienda en Balaguer (Lleida), en la avinguda dels Països Catalans, 1: horario, 1.300 m², parking y precios de Navidad.",
    "actualizado": "2026-12-19",
    "minutos": 3,
    "href": "/noticias/supermercados/consum-balaguer-apertura-diciembre-2026/"
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Qué supermercado es más barato en Navidad? La misma cesta en cada cadena',
    entradilla: 'Turrón, mazapán, panettone, cava, langostinos y salmón ahumado: cuánto cuesta la misma compra de Navidad en cada supermercado.',
    actualizado: '2026-12-18',
    minutos: 6,
    href: '/noticias/donde-comprar-mas-barato/que-supermercado-es-mas-barato-en-navidad/',
  },
  {
    seccion: 'Platos preparados',
    tipo: 'Comparativa',
    titulo: 'Platos preparados del súper: qué cadena es más barata, plato a plato',
    entradilla: 'Tortilla, lasaña, croquetas, ensaladilla, pollo asado, paella, pizza y sushi: el precio por kilo de cada plato en 22 supermercados.',
    actualizado: '2026-12-18',
    minutos: 6,
    href: '/noticias/donde-comprar-mas-barato/platos-preparados-supermercado-mas-barato/',
  },
  {
    seccion: 'Supermercados',
    tipo: 'Noticia',
    titulo: 'Alcampo abre tiendas 24 horas en gasolineras Shell de Madrid',
    entradilla: 'Alcampo y DISA abren dos tiendas Alcampo Go! en estaciones Shell de Carabanchel y Torrejón de Ardoz, abiertas 24 horas y con 1.000 productos. Dónde y precios.',
    actualizado: '2026-12-18',
    minutos: 3,
    href: '/noticias/supermercados/alcampo-go-gasolineras-shell-madrid-diciembre-2026/',
  },
  {
    seccion: 'Supermercados',
    tipo: 'Noticia',
    titulo: 'Eroski abre un supermercado en Barakaldo: dirección, horario y precios',
    entradilla: 'Eroski abrió el 17 de diciembre un Eroski City en la calle Arteagabeitia de Barakaldo: 917 m², 21 empleos, horario de 9:00 a 21:00 y precios de producto vasco.',
    actualizado: '2026-12-18',
    minutos: 3,
    href: '/noticias/supermercados/eroski-barakaldo-apertura-diciembre-2026/',
  },
  {
    seccion: 'Economía',
    tipo: 'Noticia',
    titulo: 'El BCE prevé que la comida suba un 2,8 % en 2027 y un 3 % en 2028',
    entradilla: 'El BCE sube los tipos al 2,75 % y publica previsiones: los alimentos subirán un 2,8 % en 2027 y un 3,0 % en 2028 en la zona del euro. Qué supone para la compra.',
    actualizado: '2026-12-18',
    minutos: 3,
    href: '/noticias/economia-explicada/bce-previsiones-inflacion-alimentos-diciembre-2026/',
  },
  {
    seccion: 'Supermercados',
    tipo: 'Noticia',
    titulo: 'Supermercados abiertos en Nochebuena, Navidad y Nochevieja 2026',
    entradilla: 'Qué hace cada cadena el 24, el 25 y el 31 de diciembre: cierres anticipados, horarios especiales y tiendas abiertas en Navidad.',
    actualizado: '2026-12-17',
    minutos: 4,
    href: '/noticias/supermercados/supermercados-abiertos-nochebuena-navidad-nochevieja-2026/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: 'Cordero lechal y cochinillo: dónde son más baratos en Navidad',
    entradilla: 'La pierna de cordero lechal, el cordero por piezas y el cochinillo crudo o asado más baratos por kilo de cada supermercado.',
    actualizado: '2026-12-17',
    minutos: 6,
    href: '/noticias/donde-comprar-mas-barato/precio-cordero-lechal-cochinillo-supermercado/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Guía',
    titulo: '¿Por qué se comen 12 uvas en Nochevieja?',
    entradilla: 'De dónde viene la tradición, por qué la uva del Vinalopó crece dentro de una bolsa y cuánto cuestan las uvas este año.',
    actualizado: '2026-12-17',
    minutos: 5,
    href: '/noticias/consejos-de-compra/por-que-se-comen-12-uvas-nochevieja/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde están más baratas las uvas de Nochevieja?',
    entradilla: 'Las uvas de la suerte en tarrina y la uva fresca sin semillas más baratas por kilo de cada supermercado.',
    actualizado: '2026-12-27',
    minutos: 4,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-uvas-de-la-suerte-mas-baratas/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el roscón de Reyes?',
    entradilla: 'El roscón de nata y el roscón sin relleno más baratos por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-27',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-roscon-de-reyes-mas-barato/',
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Lidl abre en Fuensalida el 17 de diciembre: horario y precios",
    "entradilla": "Lidl inaugura el jueves 17 de diciembre su primera tienda en Fuensalida (Toledo): dirección, horario, 1.530 m² y precios de productos navideños.",
    "actualizado": "2026-12-16",
    "minutos": 3,
    "href": "/noticias/supermercados/lidl-fuensalida-apertura-17-diciembre-2026/"
  },
  {
    "seccion": "Economía",
    "tipo": "Noticia",
    "titulo": "IPC de noviembre: la comida sube un 2,1 % y el aceite baja un 4,5 %",
    "entradilla": "El IPC definitivo de noviembre baja al 4,0 % y los alimentos suben un 2,1 %. Qué sube (hortalizas, frutas, pescado) y qué baja (aceite, café, leche) en la compra.",
    "actualizado": "2026-12-15",
    "minutos": 4,
    "href": "/noticias/economia-explicada/ipc-noviembre-2026-definitivo-alimentos-aceite-huevos/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Carrefour Express abre en la Avenida de Pampaneira de Granada",
    "entradilla": "Carrefour Express abrió el 11 de diciembre en la Avenida de Pampaneira, 5-6, de Granada. Horario, secciones, súpers cercanos y precios de su marca propia.",
    "actualizado": "2026-12-15",
    "minutos": 3,
    "href": "/noticias/supermercados/carrefour-express-granada-pampaneira-apertura-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Horario de Mercadona en Nochebuena y Nochevieja 2026: cierra a las 18:00",
    "entradilla": "Mercadona cerrará a las 18:00 el 24 y el 31 de diciembre, una hora antes que el año pasado. Calendario de Navidad y precios de sus productos navideños.",
    "actualizado": "2026-12-14",
    "minutos": 5,
    "href": "/noticias/supermercados/mercadona-horario-nochebuena-nochevieja-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Horario de Consum en Nochebuena y Nochevieja 2026: cierra a las 18:00",
    "entradilla": "Consum adelanta una hora el cierre el 24 y el 31 de diciembre. Calendario, franquicias Charter y precios de turrones, cava y marisco.",
    "actualizado": "2026-12-14",
    "minutos": 5,
    "href": "/noticias/supermercados/consum-horario-nochebuena-nochevieja-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Horario de HiperDino en Nochebuena y Nochevieja 2026: de 8:00 a 20:00",
    "entradilla": "HiperDino abrirá de 8:00 a 20:00 el 24 y el 31 de diciembre en Canarias. Calendario de Navidad y precios de productos navideños.",
    "actualizado": "2026-12-14",
    "minutos": 5,
    "href": "/noticias/supermercados/hiperdino-horario-nochebuena-nochevieja-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Horario de El Corte Inglés, Hipercor y Supercor en Nochebuena y Nochevieja 2026",
    "entradilla": "Cerrarán entre las 19:00 y las 20:00 el 24 y el 31 de diciembre, no a las 22:00. Calendario y precios de cava y marisco en Hipercor.",
    "actualizado": "2026-12-14",
    "minutos": 5,
    "href": "/noticias/supermercados/el-corte-ingles-hipercor-horario-nochebuena-nochevieja-2026/"
  },
  {
    "seccion": "Economía",
    "tipo": "Noticia",
    "titulo": "El AOVE baja a 2,80 €/kg en origen: ¿cuánto cuesta en el súper?",
    "entradilla": "El AOVE cae un 7,9 % en una semana en origen, a 2,80 €/kg. Qué precio tiene ya la garrafa de marca propia en cada súper y cuánto ha bajado desde noviembre.",
    "actualizado": "2026-12-14",
    "minutos": 3,
    "href": "/noticias/economia-explicada/aceite-oliva-origen-baja-precio-supermercado-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Eroski en Arteixo estrena comida preparada: menú completo desde 4,99 €",
    "entradilla": "El Eroski Center de la Avenida Fisterra (Arteixo) abre «Cocina in Situ»: platos hechos a diario, menú con postre y bebida desde 4,99 € y encargos de Navidad.",
    "actualizado": "2026-12-13",
    "minutos": 3,
    "href": "/noticias/supermercados/eroski-arteixo-cocina-in-situ-menu-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Caprabo abre en Mollet del Vallès: dirección y horario de 8 a 22 h",
    "entradilla": "El segundo Caprabo de Mollet del Vallès está en Berenguer III, 196, y abre todos los días de 8:00 a 22:00. Qué ofrece y precios para la compra de Navidad.",
    "actualizado": "2026-12-12",
    "minutos": 3,
    "href": "/noticias/supermercados/caprabo-mollet-del-valles-apertura-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "bonÀrea se muda en Santa Eugènia (Girona): nueva dirección y horario",
    "entradilla": "bonÀrea cambia el número 48 por el 51-55 de Santa Eugènia, en Girona: horario, el triple de superficie, 2.900 productos y precios para la compra de Navidad.",
    "actualizado": "2026-12-12",
    "minutos": 3,
    "href": "/noticias/supermercados/bonarea-girona-santa-eugenia-traslado-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Marisco en Lidl del 14 al 20 de diciembre: precios por kilo",
    "entradilla": "Lidl vende nécoras, buey de mar, cigalas y langostinos del 14 al 20 de diciembre: precio por kilo, qué días hay cada uno y cuáles piden Lidl Plus.",
    "actualizado": "2026-12-11",
    "minutos": 4,
    "href": "/noticias/supermercados/lidl-marisco-navidad-14-20-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Navidad en Ahorramas 2026: precios de roscones, cordero y marisco",
    "entradilla": "Ahorramas anuncia más de 4.000 referencias en promoción: precios de roscones, cordero lechal, gambón y turrones, y hasta qué día vale cada oferta.",
    "actualizado": "2026-12-11",
    "minutos": 4,
    "href": "/noticias/supermercados/ahorramas-navidad-2026-roscones-ofertas-precios/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Consum abre en Badia del Vallès: dirección, horario y parking",
    "entradilla": "El primer Consum de Badia del Vallès está en la avinguda de la Costa Brava, 15: horario, 51 plazas de parking y precios para la compra de Navidad.",
    "actualizado": "2026-12-11",
    "minutos": 3,
    "href": "/noticias/supermercados/consum-badia-del-valles-apertura-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Platos de Navidad de Mercadona 2026: precios por persona y fechas",
    "entradilla": "Mercadona vende sus platos navideños de Listo para Comer el 23, 24, 30 y 31 de diciembre: precio por persona, cambios frente a 2025 y cómo encargar.",
    "actualizado": "2026-12-10",
    "minutos": 4,
    "href": "/noticias/supermercados/mercadona-listo-para-comer-navidad-2026-precios/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Lidl e Iberdrola: 2.500 puntos de recarga y ventajas en la luz",
    "entradilla": "Lidl tendrá 2.500 puntos de recarga en más de 600 tiendas y ofrecerá ventajas en la luz con Lidl Plus: qué gana el cliente y qué falta por saber.",
    "actualizado": "2026-12-10",
    "minutos": 3,
    "href": "/noticias/supermercados/lidl-iberdrola-puntos-recarga-lidl-plus-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Marisco de Navidad en Aldi: gambón a 8,99 €/kg del 14 al 20 de diciembre",
    "entradilla": "Folleto de Aldi del 14 al 20 de diciembre en Península: gambón, langostino, cigalas, vieiras, pulpo y cordero, con precio por kilo y qué es oferta y qué no.",
    "actualizado": "2026-12-09",
    "minutos": 4,
    "href": "/noticias/supermercados/aldi-marisco-navidad-folleto-14-20-diciembre-2026/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Ahorramas en Talavera: dónde está la nueva tienda y qué ofrece",
    "entradilla": "El nuevo Ahorramas de avenida de Portugal, 44–46, suma seis mostradores de frescos. Consulta horario, servicios y productos para la compra de Navidad.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/supermercados/ahorramas-talavera-avenida-portugal-navidad/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Galets y caldo en Bonpreu i Esclat: qué ofertas compensan hasta el 14 de diciembre",
    "entradilla": "Comparamos el precio por kilo de los galets de Bonpreu y El Pavo y explicamos cómo funciona el lote de caldo de 4,99 €.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/supermercados/bonpreu-esclat-galets-caldo-diciembre/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Ofertas de Consum en diciembre: qué se descuenta hoy y qué va al cheque",
    "entradilla": "Cuatro productos del catálogo de Consum para distinguir el ahorro inmediato del saldo del Cheque Regalo y comprobar cuándo termina cada oferta.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/supermercados/consum-catalogo-diciembre-descuento-cheque-regalo/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Guía",
    "titulo": "Sobras de Navidad: cómo guardarlas, congelarlas y recalentarlas",
    "entradilla": "Cuándo refrigerar las sobras de la cena, qué hacer si han estado dos horas fuera y cómo guardar porciones sin volver a calentar toda la fuente.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/consejos-de-compra/guardar-sobras-cena-navidad/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Guía",
    "titulo": "Alérgenos en la compra de Navidad: cómo leer etiquetas y fichas online",
    "entradilla": "Qué significan los ingredientes destacados y el aviso «puede contener», y dónde pedir información si compras en un mostrador o por internet.",
    "actualizado": "2026-12-07",
    "minutos": 3,
    "href": "/noticias/consejos-de-compra/alergenos-etiquetas-compra-navidad/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "HiperDino lanza su campaña de Navidad en Canarias: cómo consultar las ofertas de tu isla",
    "entradilla": "HiperDino Navidad: seis productos del folleto del 4 al 17 de diciembre, precios, condiciones de pescadería y enlaces a catálogo y tiendas.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/supermercados/hiperdino-navidad-2026-ofertas-canarias/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Troncos de Navidad de Aldi a 5,99 €: oferta del 7 al 13 de diciembre",
    "entradilla": "Troncos Special de Aldi a 5,99 € por 500 g del 7 al 13 de diciembre en Península: variedades, otros postres, coste por porción y tiendas.",
    "actualizado": "2026-12-06",
    "minutos": 3,
    "href": "/noticias/supermercados/aldi-troncos-navidad-diciembre-2026-precio/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "El Lidl de Villanueva de la Serena se traslada al Parque Comercial Ribera del Guadiana",
    "entradilla": "Lidl traslada su tienda de Villanueva de la Serena al Parque Comercial Ribera del Guadiana. Consulta la nueva dirección y el horario habitual.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/supermercados/lidl-villanueva-serena-traslado-ribera-guadiana/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Guía",
    "titulo": "Ofertas de Dia: cómo distinguir el precio del folleto, el cupón y el coste del envío",
    "entradilla": "Consulta el folleto de tu tienda Dia y distingue entre precio rebajado, cupón del Club y coste final del pedido online.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/supermercados/dia-folleto-cupon-envio-comparar-precio/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Guía",
    "titulo": "Cómo llevar los congelados del supermercado a casa sin romper la cadena de frío",
    "entradilla": "Cómo transportar los congelados del súper, qué hacer al llegar a casa y cómo descongelarlos con las recomendaciones de AESAN.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/consejos-de-compra/congelados-supermercado-casa-cadena-frio/"
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Aldi abre en Zaragoza y Adeje: dónde están las nuevas tiendas",
    "entradilla": "Aldi suma dos supermercados en Parque Venecia (Zaragoza) y Playa Paraíso (Adeje). Consulta las direcciones y cómo comprobar el horario.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/supermercados/aldi-nuevas-tiendas-zaragoza-adeje-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Charter de Valderrobres: ofertas de Navidad hasta el 16 de diciembre",
    "entradilla": "Consulta los precios de panettone, polvorones y turrón del folleto del Charter de Valderrobres, válidos hasta el 16 de diciembre de 2026.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/supermercados/charter-valderrobres-ofertas-navidad-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Encargos de Navidad en Eroski: qué se puede reservar y cómo recogerlo",
    "entradilla": "Eroski ofrece encargos de Navidad para recoger en tienda. Consulta qué productos incluye y qué confirmar antes de reservar.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/supermercados/eroski-encargos-navidad-2026-recogida-tienda/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Mercadona online: cómo reservar el reparto de Navidad con antelación",
    "entradilla": "Mercadona permite pedir con hasta 10 días de antelación. Comprueba qué fechas y tramos de reparto admite la compra online en tu código postal.",
    "actualizado": "2026-12-06",
    "minutos": 3,
    "href": "/noticias/supermercados/mercadona-pedido-online-adelantar-navidad/"
  },
  {
    "seccion": "Cesta y precios",
    "tipo": "Guía",
    "titulo": "Peso neto y peso escurrido: cómo comparar el precio de las conservas",
    "entradilla": "Aprende a distinguir peso neto y peso escurrido y recalcula el precio por kilo de aceitunas y otras conservas con un ejemplo sencillo.",
    "actualizado": "2026-12-06",
    "minutos": 4,
    "href": "/noticias/consejos-de-compra/peso-neto-escurrido-comparar-precios-conservas/"
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde están más baratos los huevos?',
    entradilla: 'El precio de la docena de huevos en Mercadona, Lidl, Carrefour, Dia y más supermercados, y qué caja sale más barata por huevo.',
    actualizado: '2026-12-04',
    minutos: 6,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-huevos-mas-baratos/',
  },
  {
    "seccion": "Supermercados",
    "tipo": "Noticia",
    "titulo": "Lidl anuncia la apertura de Ordes para el 4 de diciembre",
    "entradilla": "Lidl prevé abrir en Ordes el 4 de diciembre. Consulta la dirección, el horario anunciado y las otras aperturas previstas para este mes.",
    "actualizado": "2026-12-04",
    "minutos": 3,
    "href": "/noticias/supermercados/lidl-ordes-apertura-diciembre-2026/"
  },
  {
    "seccion": "Navidad",
    "tipo": "Noticia",
    "titulo": "Carrefour Navidad 2026: platos listos y qué mirar al comprar",
    "entradilla": "Carrefour presenta su campaña de Navidad 2026 con más platos listos para cocinar. Consulta qué cambia y qué revisar antes de comprar.",
    "actualizado": "2026-12-04",
    "minutos": 3,
    "href": "/noticias/supermercados/carrefour-navidad-2026-promociones-platos-preparados/"
  },
  {
    "seccion": "Cesta y precios",
    "tipo": "Noticia",
    "titulo": "Aldi y su bajada del 0,2 %: qué significa para tu compra",
    "entradilla": "Aldi comunica una bajada interanual del 0,2 % en su surtido sin frescos. Qué mide el dato y cómo comparar su gama navideña.",
    "actualizado": "2026-12-04",
    "minutos": 3,
    "href": "/noticias/supermercados/aldi-precios-noviembre-2026-sin-frescos/"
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
    "href": "/noticias/consejos-de-compra/segunda-unidad-70-descuento-supermercado/"
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el aceite de oliva?',
    entradilla: 'El aceite de oliva virgen extra más barato por litro de cada supermercado: botella de 1 litro, garrafa de 5 y qué mirar en la etiqueta.',
    actualizado: '2026-12-04',
    minutos: 6,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-aceite-de-oliva-mas-barato/',
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barata la leche?',
    entradilla: 'La leche entera y semidesnatada más barata por litro de cada supermercado, en brik suelto o en pack de seis.',
    actualizado: '2026-12-04',
    minutos: 6,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-leche-mas-barata/',
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el café molido?',
    entradilla: 'El café molido más barato por kilo de cada supermercado, natural o mezcla, y qué paquete sale mejor.',
    actualizado: '2026-12-04',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-cafe-molido-mas-barato/',
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barata la pechuga de pollo?',
    entradilla: 'La pechuga de pollo fresca más barata por kilo de cada supermercado y cuándo compensa la bandeja familiar.',
    actualizado: '2026-12-04',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-pechuga-de-pollo-mas-barata/',
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el tomate frito?',
    entradilla: 'El tomate frito más barato por kilo de cada supermercado, en brik, frasco o pack de tres.',
    actualizado: '2026-12-04',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-tomate-frito-mas-barato/',
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el arroz?',
    entradilla: 'El arroz redondo más barato por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-04',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-arroz-mas-barato/',
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el atún en lata?',
    entradilla: 'El atún en aceite más barato por kilo de cada supermercado y por qué conviene mirar el peso escurrido.',
    actualizado: '2026-12-04',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-atun-mas-barato/',
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barata la mantequilla?',
    entradilla: 'La mantequilla más barata por kilo de cada supermercado, en pastilla o tarrina.',
    actualizado: '2026-12-04',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-mantequilla-mas-barata/',
  },
  {
    seccion: 'Cesta y precios',
    tipo: 'Comparativa',
    titulo: '¿Dónde están más baratas las lentejas y los garbanzos?',
    entradilla: 'Las lentejas secas y los garbanzos cocidos más baratos por kilo de cada supermercado.',
    actualizado: '2026-12-04',
    minutos: 6,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-legumbres-mas-baratas/',
  },

  {
    seccion: 'Navidad',
    tipo: 'Análisis',
    titulo: 'Los mejores panettones de supermercado de 2026',
    entradilla: 'Qué lleva cada panettone por dentro (mantequilla o margarina) y cuánto cuesta el kilo en Mercadona, Dia, Carrefour, Eroski y más.',
    actualizado: '2026-12-03',
    minutos: 7,
    href: '/noticias/donde-comprar-mas-barato/mejores-panettones-supermercado/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el turrón de chocolate crujiente?',
    entradilla: 'El turrón de chocolate crujiente más barato por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-03',
    minutos: 4,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-turron-chocolate-mas-barato/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde están más baratos los langostinos cocidos?',
    entradilla: 'Los langostinos cocidos más baratos por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-03',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-langostinos-mas-baratos/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el cava?',
    entradilla: 'El cava brut y el semiseco más baratos por litro de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-03',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-cava-mas-barato/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde están más baratos los polvorones?',
    entradilla: 'Los polvorones de almendra más baratos por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-02',
    minutos: 4,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-polvorones-mas-baratos/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el mazapán?',
    entradilla: 'Las figuritas de mazapán más baratas por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-02',
    minutos: 4,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-mazapan-mas-barato/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el turrón?',
    entradilla: 'El turrón blando y el duro más baratos por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-02',
    minutos: 5,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-turron-mas-barato/',
  },
  {
    seccion: 'Navidad',
    tipo: 'Comparativa',
    titulo: '¿Dónde está más barato el panettone?',
    entradilla: 'El panettone más barato por kilo de cada supermercado, con los precios de esta semana.',
    actualizado: '2026-12-02',
    minutos: 4,
    href: '/noticias/donde-comprar-mas-barato/donde-comprar-panettone-mas-barato/',
  },
];

// Explicadores destacados en la portada (ids de src/content/economia/). El
// resto se listan en /noticias/economia-explicada/. Los `href` de NOTICIAS
// siguen /noticias/<categoría>/<id>/ (lib/economia/bloques.js); la portada los
// recalcula desde la colección, así que una categoría cambiada no los rompe.
export const EXPLICADORES_PORTADA = ['que-es-el-ipc', 'que-es-la-inflacion', 'reduflacion', 'iva-de-los-alimentos'];
