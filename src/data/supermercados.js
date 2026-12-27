// Datos de las páginas por supermercado (/supermercados/*) — plan AEO F2.
// Reglas de redacción (ver AEO.md): respuesta directa primero, cifras
// concretas pero prudentes (los catálogos fluctúan cada semana → "más de",
// "en torno a"), y contenido ÚNICO por súper (si fueran clones, Google los
// trata como doorway pages).
// ⚠️ Regla de oro: solo afirmar lo que la app PUBLICADA tiene. Al desplegar
// un súper nuevo en la app: añadir su entrada aquí + tocar la FAQ y llms.txt.
// El texto de `faqs[].a` alimenta a la vez el HTML visible y el schema
// FAQPage (deben coincidir); admite el HTML que Google permite (a, ul, li…).

export const UPDATED = '2026-10-16';

export const STORES = [
  {
    slug: 'mercadona',
    name: 'Mercadona',
    logo: '/stores/mercadona.webp',
    title: 'Productos y precios de Mercadona: catálogo completo | QuéFalta',
    description:
      'Todos los productos de Mercadona con su precio real, por secciones y con buscador. Ficha con ingredientes y alérgenos, y nombres también en catalán. Gratis y sin registro.',
    summary:
      'El catálogo completo con precios reales, la ficha de producto más detallada y nombres también en catalán.',
    intro:
      'QuéFalta te permite hacer la lista de la compra de Mercadona con su catálogo completo: buscas cualquier producto, ves su precio y formato reales y lo añades con un toque a una cesta compartida que todo tu grupo ve en tiempo real. Gratis y sin anuncios.',
    datos: [
      'El catálogo completo de Mercadona, con el precio, la imagen y el formato de cada producto.',
      'Ficha de producto muy completa: ingredientes, alérgenos, valores nutricionales, origen o proveedor y conservación.',
      'Nombres de producto también en catalán, si usas la app en ese idioma.',
      'Los datos proceden de la API pública de Mercadona; parte de la información se consulta en vivo.',
    ],
    faqs: [
      {
        q: '¿Puedo consultar los precios de Mercadona sin usar su app?',
        a: 'Sí. QuéFalta muestra el catálogo de Mercadona con sus precios de forma gratuita: buscas cualquier producto, ves su precio y formato y lo añades a tu lista de la compra compartida. No necesitas cuenta de Mercadona ni pasar por su web.',
      },
      {
        q: '¿Qué información muestra la ficha de un producto de Mercadona?',
        a: 'Ingredientes, alérgenos, valores nutricionales, origen o proveedor y conservación, cuando Mercadona los publica. También la foto, el formato y el precio por unidad de medida, útil para comparar formatos antes de añadir el producto a la cesta.',
      },
    ],
  },
  {
    slug: 'lidl',
    name: 'Lidl',
    logo: '/stores/lidl.webp',
    title: 'Catálogo y ofertas de Lidl con precios por tienda | QuéFalta',
    description:
      'Consulta Lidl con QuéFalta Plus: catálogo alimentario, precios, ofertas, novedades y cambios de precio de la tienda que elijas. Añade productos a tu lista compartida.',
    summary:
      'Catálogo alimentario, precios y ofertas de la tienda que elijas, con las promociones Lidl Plus identificadas.',
    intro:
      'Con QuéFalta Plus puedes elegir tu tienda Lidl y consultar su catálogo alimentario con el precio, la disponibilidad, las ofertas y el formato de cada producto. Las promociones exclusivas para clientes Lidl Plus aparecen identificadas junto con sus condiciones y fechas de vigencia.',
    datos: [
      'Miles de productos del catálogo alimentario de la tienda Lidl seleccionada.',
      'Precio, disponibilidad, imagen, formato y precio por kilo, litro o unidad cuando Lidl los publica.',
      'Ofertas vigentes con sus condiciones y fechas, diferenciando las promociones exclusivas para clientes Lidl Plus.',
      'Acceso incluido en QuéFalta Plus; el surtido y los precios pueden variar entre tiendas.',
    ],
    faqs: [
      {
        q: '¿Los precios de Lidl son los de mi tienda?',
        a: 'QuéFalta muestra el catálogo, la disponibilidad y los precios correspondientes a la tienda Lidl que elijas en la app. También conserva esa selección al pasar entre Catálogo, Ofertas, Novedades y Cambios de precio. El importe final puede cambiar en el establecimiento o según la fecha de consulta.',
      },
      {
        q: '¿Necesito QuéFalta Plus para consultar Lidl?',
        a: 'Sí. El acceso a Lidl está incluido en QuéFalta Plus. Puedes consultar el catálogo alimentario de la tienda seleccionada, sus ofertas, novedades y cambios de precio, además de distinguir las promociones exclusivas para clientes Lidl Plus y ver sus condiciones y fechas de vigencia.',
      },
    ],
  },
  {
    slug: 'carrefour',
    name: 'Carrefour',
    logo: '/stores/carrefour.webp',
    title: 'Catálogo y ofertas de Carrefour: más de 15.000 productos | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Carrefour, con más de 15.000 productos de su supermercado online: precios actualizados cada semana y ficha con ingredientes y alérgenos. Y haz tu lista compartida, gratis.',
    summary:
      'El catálogo más amplio de la app: más de 15.000 productos del supermercado online, con ficha detallada.',
    intro:
      'QuéFalta incluye más de 15.000 productos del supermercado online de Carrefour —el catálogo más amplio de la app— con su precio, imagen y formato. Añádelos a una lista compartida en tiempo real y estima el total de la cesta antes de ir a comprar.',
    datos: [
      'Más de 15.000 productos del supermercado online de Carrefour: el catálogo más amplio de QuéFalta.',
      'Ficha de producto detallada: ingredientes, alérgenos, valores nutricionales, conservación y denominación.',
      'Precios sincronizados cada semana con carrefour.es.',
    ],
    faqs: [
      {
        q: '¿Cuántos productos de Carrefour hay en QuéFalta?',
        a: 'Más de 15.000 productos del supermercado online de Carrefour, el catálogo más amplio de la app. Se sincroniza cada semana con carrefour.es, de modo que el surtido y los precios se mantienen al día sin que tengas que hacer nada.',
      },
      {
        q: '¿Los precios de Carrefour son los de mi tienda?',
        a: 'Son los del supermercado online de carrefour.es, así que pueden variar ligeramente respecto a tu hipermercado o súper más cercano. Úsalos como referencia para estimar el total de la cesta; el precio final es siempre el del punto de venta.',
      },
    ],
  },
  {
    slug: 'consum',
    name: 'Consum',
    logo: '/stores/consum.webp',
    title: 'Catálogo y ofertas de Consum con precios por zona | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Consum, con en torno a 9.000 productos de su tienda online: precio, imagen y formato, actualizados cada semana. Y haz tu lista compartida, gratis.',
    summary:
      'En torno a 9.000 productos de la tienda online, con precio y formato siempre visibles.',
    intro:
      'QuéFalta incluye en torno a 9.000 productos de la tienda online de Consum con su precio, imagen y formato, para hacer la lista de la compra compartida con tu familia o tu piso y ver los cambios en tiempo real. Gratis y sin anuncios.',
    datos: [
      'En torno a 9.000 productos de la tienda online de Consum.',
      'Precio, imagen y formato siempre visibles; actualización semanal.',
      'Sin ficha de ingredientes: Consum no publica esa información en su tienda online.',
    ],
    faqs: [
      {
        q: '¿Puedo hacer la lista de la compra de Consum con QuéFalta?',
        a: 'Sí. QuéFalta incluye en torno a 9.000 productos de la tienda online de Consum con su precio, imagen y formato: los buscas, los añades a la cesta compartida y todo tu grupo ve los cambios en tiempo real. Gratis y sin anuncios.',
      },
      {
        q: '¿Los productos de Consum tienen ficha con ingredientes?',
        a: 'De momento no: Consum no publica los ingredientes ni la información nutricional en su tienda online, así que la ficha muestra el precio, el formato y la imagen. En los supermercados que sí los publican —Mercadona, Carrefour, Dia o bonÀrea— verás la ficha completa.',
      },
    ],
  },
  {
    slug: 'dia',
    name: 'Dia',
    logo: '/stores/dia.webp',
    title: 'Catálogo de Dia: más de 5.000 productos con precio | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Dia, con más de 5.000 productos de su catálogo online, marcas propias incluidas: precios semanales y ficha con ingredientes y nutrición. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 5.000 productos, marcas propias incluidas, con ficha de ingredientes y nutrición.',
    intro:
      'QuéFalta incluye más de 5.000 productos del catálogo online de Dia —marcas propias incluidas— con su precio, imagen y formato. Haz la lista de la compra compartida en tiempo real y consulta la ficha de muchos productos antes de añadirlos a la cesta.',
    datos: [
      'Más de 5.000 productos del catálogo online de Dia, marcas propias incluidas.',
      'Ficha con ingredientes, valores nutricionales, conservación y preparación cuando Dia los publica.',
      'Precios sincronizados cada semana con dia.es.',
    ],
    faqs: [
      {
        q: '¿Puedo ver los precios de Dia antes de ir a la tienda?',
        a: 'Sí. QuéFalta incluye más de 5.000 productos del catálogo online de Dia con su precio actualizado cada semana. Puedes estimar el total de tu cesta antes de salir de casa y compartir la lista con quien vaya a hacer la compra.',
      },
      {
        q: '¿QuéFalta incluye las marcas propias de Dia?',
        a: 'Sí: el catálogo incluye tanto las marcas propias de Dia como el resto de marcas de su tienda online. Muchos productos incorporan además su ficha con ingredientes, valores nutricionales, conservación y modo de preparación.',
      },
    ],
  },
  {
    slug: 'bonpreu',
    name: 'Bonpreu i Esclat',
    updated: '2026-11-13',
    logo: '/stores/bonpreuesclat.webp',
    title: 'Catálogo y ofertas de Bonpreu i Esclat de esta semana | QuéFalta',
    // h1 del catálogo de arriba; el bloque informativo usa «… en QuéFalta».
    catalogHeading: 'Catálogo y ofertas de Bonpreu i Esclat',
    description:
      'Consulta el catálogo de Bonpreu i Esclat y todas sus ofertas de esta semana sin poner el código postal: precios rebajados, 2ª unidad, 3x2 y lotes. En catalán y castellano.',
    summary:
      'El catálogo de la tienda online del grupo Bon Preu y sus ofertas de la semana, en catalán y castellano.',
    intro:
      'En QuéFalta puedes ver las ofertas de esta semana de Bonpreu i Esclat y navegar por todo su catálogo con precios, directamente en la web y sin poner el código postal. Con la app, además, añades los productos a una lista de la compra compartida que tu pareja, familia o compañeros de piso ven en tiempo real.',
    links: [
      { href: '/supermercados/bonpreu/ofertas/', label: 'Ver las ofertas de esta semana', primary: true },
      { href: '#catalogo', label: 'Ver todo el catálogo' },
    ],
    guide: {
      title: 'Cómo preparar tu lista de la compra de Bonpreu',
      steps: [
        { title: 'Mira las ofertas de la semana', text: 'En la <a href="/supermercados/bonpreu/ofertas/">página de ofertas de Bonpreu i Esclat</a> tienes todos los productos rebajados, con 2ª unidad con descuento, 3x2 o lotes, ordenados por sección.' },
        { title: 'Busca y revisa los productos', text: 'Busca por nombre o navega por categorías en el <a href="#catalogo">catálogo de Bonpreu i Esclat</a> de arriba. Comprueba el formato y el precio antes de añadir cada producto a la lista.' },
        { title: 'Comparte la lista con tu grupo', text: 'En la app QuéFalta, crea un grupo e invita a tu gente por enlace o por @usuario. Ajustad las cantidades y consultad el total estimado de la cesta.' },
        { title: 'Marca lo que ya habéis recogido', text: 'En el supermercado, marcad los productos que ya están en el carrito. El resto del grupo verá los cambios en su móvil.' },
      ],
    },
    pricing: {
      title: 'De dónde salen los precios y las ofertas',
      paragraphs: [
        'Los datos proceden de la tienda online del grupo Bon Preu y se actualizan cada semana, ofertas incluidas. QuéFalta agrupa Bonpreu i Esclat en un único supermercado.',
        'El catálogo online sirve como referencia para preparar la compra. No garantiza que cada producto esté disponible en todos los establecimientos, ni que el precio coincida con el de una tienda concreta. Comprueba siempre el precio y las condiciones de la promoción en el punto de venta.',
      ],
    },
    datos: [
      'El catálogo de la tienda online del grupo Bon Preu (Bonpreu i Esclat).',
      'Bilingüe de forma nativa: los productos se muestran en catalán o en castellano según el idioma de la app.',
      'Miles de productos con precio y formato, actualizados cada semana.',
    ],
    faqs: [
      {
        q: '¿Dónde consulto el catálogo y las ofertas de Bonpreu?',
        a: 'Aquí mismo, en la web: el <a href="/supermercados/bonpreu/">catálogo de Bonpreu i Esclat</a> se navega por secciones y las <a href="/supermercados/bonpreu/ofertas/">ofertas de esta semana</a> tienen su propia página. No hace falta registrarse ni poner el código postal. En la app para iPhone o Android puedes, además, añadir los productos a una lista compartida.',
      },
      {
        q: '¿Puedo ver el catálogo de Bonpreu en catalán?',
        a: 'Sí. El catálogo de Bonpreu i Esclat se muestra en catalán o en castellano según el idioma que tengas configurado en la app; el catalán es el idioma nativo de su tienda online. La interfaz de QuéFalta también está disponible en ambos idiomas.',
      },
      {
        q: '¿Bonpreu y Esclat comparten catálogo en QuéFalta?',
        a: 'Sí. Las dos enseñas del grupo Bon Preu comparten tienda online, y QuéFalta las muestra como un único supermercado: miles de productos con su precio y su formato, actualizados cada semana.',
      },
      {
        q: '¿Dónde está el folleto de Bonpreu i Esclat de esta semana?',
        a: 'Bonpreu i Esclat publica su folleto cada quince días en su <a href="https://ofertes.bonpreuesclat.cat/.ofertes/">visor oficial de ofertas</a>, y puedes verlo página a página en <a href="/supermercados/bonpreu/folleto/">la página del folleto</a>. En QuéFalta tienes también las <a href="/supermercados/bonpreu/ofertas/">ofertas de esta semana de su tienda online</a> en una sola página, por secciones y con el precio que pagas, para compararlas con otros supermercados. QuéFalta es una app independiente.',
      },
      {
        q: '¿Puedo pagar o pedir la compra de Bonpreu desde QuéFalta?',
        a: 'QuéFalta sirve para organizar y compartir tu lista, no para tramitar ni pagar pedidos de Bonpreu i Esclat. Para comprar online, utiliza los canales oficiales del supermercado.',
      },
      {
        q: '¿Los precios coinciden con los de mi Bonpreu o Esclat?',
        a: 'Son precios de referencia de la tienda online, no una garantía del precio de cada establecimiento. Pueden variar según la tienda, la fecha o las condiciones de una oferta. El total de tu lista es una estimación; el importe final lo determina el supermercado.',
      },
    ],
  },
  {
    slug: 'bonarea',
    name: 'bonÀrea',
    logo: '/stores/bonarea.webp',
    title: 'Catálogo de bonÀrea con ficha en castellano y catalán | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de la tienda online de bonÀrea: precio, imagen, formato y ficha bilingüe con ingredientes, alérgenos y nutrición. Y haz tu lista compartida, gratis.',
    summary:
      'Catálogo y ficha de producto bilingües (castellano y catalán), con ingredientes y nutrición.',
    intro:
      'QuéFalta incluye el catálogo online de bonÀrea con el precio, la imagen y el formato de cada producto, y ficha bilingüe (castellano y catalán) con ingredientes, alérgenos y valores nutricionales. Comparte la lista con tu grupo y ved los cambios en tiempo real.',
    datos: [
      'El catálogo de la tienda online de bonÀrea, con precio, imagen y formato.',
      'Ficha de producto bilingüe (castellano y catalán): ingredientes, alérgenos, valores nutricionales, conservación y origen.',
      'Actualización semanal de precios y surtido.',
    ],
    faqs: [
      {
        q: '¿Qué información muestra la ficha de un producto de bonÀrea?',
        a: 'Ingredientes, alérgenos, valores nutricionales, conservación, denominación y origen, cuando bonÀrea los publica — en castellano y en catalán. Además del precio, la imagen y el formato de cada producto, actualizados cada semana.',
      },
      {
        q: '¿Puedo usar QuéFalta con bonÀrea en catalán?',
        a: 'Sí. Tanto la interfaz de la app como el catálogo y las fichas de producto de bonÀrea están disponibles en catalán y en castellano. QuéFalta muestra automáticamente el idioma que tengas configurado en la app.',
      },
    ],
  },
  {
    slug: 'sorli',
    name: 'Sorli',
    logo: '/stores/sorli.webp',
    title: 'Catálogo y ofertas de Sorli: más de 9.500 productos | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Sorli, con más de 9.500 productos de Sorliclic: precios, formatos, ofertas y nombres en castellano y catalán. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 9.500 productos de Sorliclic, en castellano y catalán, con precios y ofertas.',
    intro:
      'QuéFalta incluye más de 9.500 productos de Sorliclic, la tienda online de Sorli, con su precio, imagen y formato. El catálogo está disponible en castellano y catalán e incorpora las promociones que publica la cadena para que puedas preparar y compartir la cesta antes de comprar.',
    datos: [
      'Más de 9.500 productos del catálogo online de Sorli.',
      'Nombres y categorías en castellano y catalán, según el idioma de la app.',
      'Precio por formato, precio por unidad de medida y promociones vigentes cuando Sorli las publica.',
      'Precios y surtido sincronizados cada semana con Sorliclic.',
    ],
    faqs: [
      {
        q: '¿Puedo consultar el catálogo de Sorli en catalán?',
        a: 'Sí. QuéFalta muestra los nombres y las categorías de Sorli en castellano o catalán según el idioma configurado en la app. El catálogo incluye más de 9.500 productos de Sorliclic con su imagen, formato, precio y precio por unidad de medida.',
      },
      {
        q: '¿Qué ofertas de Sorli aparecen en QuéFalta?',
        a: 'QuéFalta incorpora las promociones que Sorli publica en su catálogo online, como descuentos directos, lotes, 3x2 o segunda unidad rebajada. La disponibilidad y las fechas pueden cambiar, así que el precio final es siempre el que indique Sorli en el momento de comprar.',
      },
    ],
  },
  {
    slug: 'eroski',
    name: 'Eroski',
    logo: '/stores/eroski.webp',
    title: 'Catálogo y ofertas de Eroski: más de 22.000 productos | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Eroski, con más de 22.000 productos: precios, ofertas y fichas con ingredientes, nutrición y conservación. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 22.000 productos, con ofertas y fichas de ingredientes, nutrición y conservación.',
    intro:
      'QuéFalta incluye más de 22.000 productos del supermercado online de Eroski con su precio, imagen, formato y marca. Puedes consultar las promociones y la ficha de muchos productos, y añadirlos a una lista compartida que todo el grupo actualiza en tiempo real.',
    datos: [
      'Más de 22.000 productos del supermercado online de Eroski.',
      'Ficha con ingredientes, información nutricional, conservación y fabricante cuando Eroski los publica.',
      'Promociones identificadas a partir de las ofertas visibles en su tienda online.',
      'Catálogo en castellano, sincronizado cada semana.',
    ],
    faqs: [
      {
        q: '¿Cuántos productos de Eroski hay en QuéFalta?',
        a: 'Más de 22.000 productos del supermercado online de Eroski, con imagen, formato, marca y precio. El catálogo se sincroniza cada semana y permite buscar por categorías antes de añadir cada producto a la lista de la compra compartida.',
      },
      {
        q: '¿Los productos de Eroski incluyen ingredientes y nutrición?',
        a: 'Muchos sí. Cuando Eroski publica la información, QuéFalta muestra ingredientes, valores nutricionales por 100 g o 100 ml, condiciones de conservación y fabricante. No todas las fichas de la cadena contienen los mismos campos, por lo que algunos productos muestran solo los datos disponibles.',
      },
    ],
  },
  {
    slug: 'caprabo',
    name: 'Caprabo',
    logo: '/stores/caprabo.webp',
    title: 'Catálogo y ofertas de Caprabo: más de 12.000 productos | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Caprabo, con más de 12.000 productos: precios, ofertas y fichas con ingredientes, nutrición y conservación. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 12.000 productos de Caprabo, con promociones y ficha detallada cuando está disponible.',
    intro:
      'QuéFalta reúne más de 12.000 productos de Capraboacasa con su precio, imagen, formato y marca. Busca por categorías, consulta las promociones y la información detallada que publica Caprabo, y prepara una cesta compartida en tiempo real con tu familia o tu grupo.',
    datos: [
      'Más de 12.000 productos de la tienda online Capraboacasa.',
      'Ficha con ingredientes, información nutricional, conservación y fabricante cuando están disponibles.',
      'Promociones visibles en el catálogo online de Caprabo.',
      'Catálogo en castellano, sincronizado cada semana.',
    ],
    faqs: [
      {
        q: '¿Puedo preparar la compra de Caprabo con QuéFalta?',
        a: 'Sí. Puedes buscar entre más de 12.000 productos de Caprabo, ver su precio, imagen, formato y marca, y añadirlos a una cesta compartida. Todos los miembros del grupo ven al instante qué falta y qué productos ya están en el carrito.',
      },
      {
        q: '¿Qué información muestran las fichas de Caprabo?',
        a: 'Cuando Caprabo la publica, la ficha incluye ingredientes, valores nutricionales, condiciones de conservación y fabricante. También verás la imagen, el formato, la marca y el precio del producto; las promociones se muestran cuando están identificadas en el catálogo online.',
      },
    ],
  },
  {
    slug: 'condis',
    name: 'Condis',
    logo: '/stores/condis.webp',
    title: 'Catálogo y ofertas de Condis en castellano y catalán | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Condis, con más de 7.500 productos: precios, ofertas y fichas en castellano y catalán. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 7.500 productos, bilingües y con ficha de ingredientes y nutrición cuando se publica.',
    intro:
      'QuéFalta incluye más de 7.500 productos de la tienda online de Condis con precio, imagen, formato y marca. Los nombres y categorías están disponibles en castellano y catalán, y muchos artículos incorporan su ficha para consultar ingredientes y nutrición antes de añadirlos a la lista.',
    datos: [
      'Más de 7.500 productos del supermercado online de Condis.',
      'Nombres y categorías en castellano y catalán.',
      'Ficha con ingredientes, información nutricional, conservación y fabricante cuando Condis los publica.',
      'Precio de referencia de su tienda online y sincronización semanal.',
    ],
    faqs: [
      {
        q: '¿El catálogo de Condis está disponible en catalán?',
        a: 'Sí. QuéFalta muestra los nombres y las categorías de Condis en castellano o catalán según el idioma configurado en la app. El catálogo contiene más de 7.500 productos con su imagen, formato, marca y precio de referencia.',
      },
      {
        q: '¿Los precios de Condis son iguales en todas las tiendas?',
        a: 'QuéFalta usa como referencia el precio publicado por la tienda online de Condis para el área de Barcelona. El surtido disponible puede variar entre establecimientos y el precio final es siempre el indicado por la tienda donde hagas la compra.',
      },
    ],
  },
  {
    slug: 'ametller',
    name: 'Ametller Origen',
    logo: '/stores/ametller.webp',
    title: 'Catálogo y ofertas de Ametller Origen: más de 3.000 productos | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Ametller Origen, con más de 3.000 productos en castellano y catalán, precios, ofertas e información nutricional. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 3.000 productos en castellano y catalán, con ofertas y ficha nutricional detallada.',
    intro:
      'QuéFalta incluye más de 3.000 productos de la tienda online de Ametller Origen, con nombres en castellano y catalán, precio, imagen, formato y marca. Muchos incorporan además ingredientes, información nutricional, conservación y origen para consultar la ficha antes de preparar la cesta.',
    datos: [
      'Más de 3.000 productos de la tienda online de Ametller Origen.',
      'Catálogo y fichas disponibles en castellano y catalán.',
      'Ingredientes, valores nutricionales, conservación y origen cuando la cadena los publica.',
      'Ofertas, precios y surtido sincronizados cada semana.',
    ],
    faqs: [
      {
        q: '¿Qué información de Ametller Origen muestra QuéFalta?',
        a: 'Más de 3.000 productos con su nombre, imagen, formato, marca y precio. Cuando Ametller Origen facilita el detalle, también puedes consultar ingredientes, valores nutricionales, conservación y origen antes de añadir el producto a tu lista de la compra.',
      },
      {
        q: '¿Ametller Origen aparece en castellano y catalán?',
        a: 'Sí. Tanto los nombres del catálogo como la información de las fichas se muestran en castellano o catalán según el idioma de QuéFalta. La disponibilidad de cada campo depende de lo que Ametller Origen publique para ese producto.',
      },
    ],
  },
  {
    slug: 'aldi',
    name: 'Aldi',
    logo: '/stores/aldi.webp',
    title: 'Catálogo y ofertas de Aldi: más de 1.800 productos | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Aldi, con más de 1.800 productos de su catálogo online: precio, formato, precio por unidad y ofertas. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 1.800 productos del catálogo online, con precio por unidad y ofertas identificadas.',
    intro:
      'QuéFalta incluye más de 1.800 productos del catálogo online de Aldi con su precio, imagen, formato y precio por unidad de medida. También identifica las ofertas publicadas por la cadena para que puedas preparar una cesta compartida y estimar el total antes de comprar.',
    datos: [
      'Más de 1.800 productos del catálogo online de Aldi.',
      'Precio del envase y precio por kilo, litro o unidad cuando está disponible.',
      'Promociones y precio anterior cuando Aldi los publica.',
      'Precios nacionales de referencia para la Península y sincronización semanal.',
    ],
    faqs: [
      {
        q: '¿Puedo consultar los precios de Aldi en QuéFalta?',
        a: 'Sí. QuéFalta incluye más de 1.800 productos del catálogo online de Aldi con precio, imagen, formato y, cuando está disponible, precio por kilo, litro o unidad. También muestra las promociones que la cadena identifica en su catálogo.',
      },
      {
        q: '¿Los precios de Aldi son iguales en toda España?',
        a: 'QuéFalta muestra los precios nacionales de referencia publicados por Aldi para la Península. La propia cadena puede indicar condiciones diferentes para Canarias y el precio o la disponibilidad final pueden variar en cada tienda, por lo que deben tomarse como orientativos.',
      },
    ],
  },
  {
    slug: 'hiperdino',
    name: 'HiperDino',
    logo: '/stores/hiperdino.webp',
    title: 'Catálogo y ofertas de HiperDino para Canarias | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de HiperDino, con más de 14.000 productos de su supermercado online para Canarias: precios, formatos y ofertas. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 14.000 productos del supermercado online de referencia en Canarias, con precios y ofertas.',
    intro:
      'QuéFalta incluye más de 14.000 productos del supermercado online de HiperDino, cadena disponible en Canarias. Consulta su precio, imagen y formato, encuentra las ofertas publicadas y añade los productos a una lista que puedes compartir y actualizar en tiempo real.',
    datos: [
      'Más de 14.000 productos del supermercado online de HiperDino.',
      'Catálogo específico para Canarias, con precios que incluyen IGIC.',
      'Precio, imagen, formato y ofertas cuando existe un precio anterior publicado.',
      'Surtido y precios sincronizados cada semana.',
    ],
    faqs: [
      {
        q: '¿HiperDino está disponible fuera de Canarias?',
        a: 'HiperDino opera en Canarias y QuéFalta muestra su catálogo a los usuarios de esa comunidad autónoma. Incluye más de 14.000 productos de su supermercado online con imagen, formato y precio, además de las ofertas que publica la cadena.',
      },
      {
        q: '¿Los precios de HiperDino incluyen IGIC?',
        a: 'Sí. Los precios proceden del supermercado online de HiperDino para Canarias e incluyen el impuesto aplicado allí. Son orientativos y pueden cambiar según la tienda, la disponibilidad o la promoción vigente; el importe final es siempre el del punto de venta.',
      },
    ],
  },
  {
    slug: 'alcampo',
    name: 'Alcampo',
    logo: '/stores/alcampo.webp',
    title: 'Catálogo de Alcampo: más de 16.000 productos con precio | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Alcampo, con más de 16.000 productos: precios, ofertas y fichas con ingredientes, nutrición y origen. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 16.000 productos, con ofertas y fichas de ingredientes, nutrición, conservación y origen.',
    intro:
      'QuéFalta incluye más de 16.000 productos de la compra online de Alcampo con precio, imagen, formato y marca. Consulta sus ofertas y la ficha detallada que publica la cadena, y añade los productos a una cesta compartida para organizar la compra en tiempo real.',
    datos: [
      'Más de 16.000 productos del supermercado online de Alcampo.',
      'Ficha con ingredientes, información nutricional, conservación, preparación y origen cuando están disponibles.',
      'Precio por unidad de medida y promociones publicadas por la cadena.',
      'Catálogo y precios sincronizados cada semana.',
    ],
    faqs: [
      {
        q: '¿Cuántos productos de Alcampo hay en QuéFalta?',
        a: 'Más de 16.000 productos de su supermercado online con imagen, formato, marca y precio. Puedes buscar por categorías, consultar el precio por unidad de medida cuando está disponible y añadir cada artículo a la cesta compartida.',
      },
      {
        q: '¿Qué contiene la ficha de producto de Alcampo?',
        a: 'Cuando Alcampo publica la información, QuéFalta muestra ingredientes, valores nutricionales, conservación, preparación, denominación y origen. También incorpora las ofertas identificadas en la tienda online; algunos productos pueden tener una ficha más breve si la cadena no facilita todos los campos.',
      },
    ],
  },
  {
    slug: 'plusfresc',
    name: 'Plusfresc',
    logo: '/stores/plusfresc.webp',
    title: 'Catálogo y ofertas de Plusfresc en castellano y catalán | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Plusfresc, con cerca de 8.000 productos en castellano y catalán, precios por zona, ofertas y ficha nutricional. Y haz tu lista compartida, gratis.',
    summary:
      'Cerca de 8.000 productos bilingües, con surtido y precios adaptados al centro de compra.',
    intro:
      'QuéFalta incluye cerca de 8.000 productos de la tienda online de Plusfresc, con nombres en castellano y catalán, precio, imagen y formato. El catálogo adapta el surtido y los precios al centro asociado al código postal y ofrece fichas detalladas cuando la cadena las publica.',
    datos: [
      'Cerca de 8.000 productos de la tienda online de Plusfresc.',
      'Nombres y categorías en castellano y catalán.',
      'Surtido, precios y ofertas adaptados al centro de preparación asociado al código postal.',
      'Ficha con ingredientes, alérgenos, información nutricional y conservación cuando está disponible.',
    ],
    faqs: [
      {
        q: '¿Los precios de Plusfresc cambian según mi zona?',
        a: 'Sí. La tienda online de Plusfresc sirve el surtido y algunos precios según el centro de preparación asociado al código postal. QuéFalta usa esa ubicación para mostrar el catálogo disponible y el precio de referencia más adecuado para la zona.',
      },
      {
        q: '¿El catálogo de Plusfresc está en catalán?',
        a: 'Sí. Los nombres y las categorías están disponibles en castellano y catalán. Además, cuando Plusfresc publica la información, la ficha del producto incluye ingredientes, alérgenos, valores nutricionales y condiciones de conservación.',
      },
    ],
  },
  {
    slug: 'gadis',
    name: 'Gadis',
    logo: '/stores/gadis.webp',
    title: 'Catálogo de Gadis: más de 10.000 productos con precio | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Gadis, con más de 10.000 productos de Gadisline: precios, formatos, ofertas y precio por kilo, litro o unidad. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 10.000 productos de Gadisline, con precios, formatos y promociones para Galicia y Castilla y León.',
    intro:
      'QuéFalta incluye más de 10.000 productos de Gadisline con su precio, imagen y formato. El catálogo está disponible para Galicia y Castilla y León e incorpora las promociones publicadas por la cadena para preparar una cesta compartida antes de comprar.',
    datos: [
      'Más de 10.000 productos publicados del supermercado online Gadisline.',
      'Precio, imagen, formato y precio por kilo, litro o unidad cuando está disponible.',
      'Ofertas y novedades identificadas a partir de la información publicada por Gadis.',
      'Cadena disponible en Galicia y Castilla y León; el surtido y los precios pueden variar según la tienda o la zona.',
    ],
    faqs: [
      {
        q: '¿Dónde está disponible Gadis en QuéFalta?',
        a: 'QuéFalta muestra Gadis a los usuarios de Galicia y Castilla y León. El catálogo incluye más de 10.000 productos de Gadisline con imagen, formato y precio, además de las promociones que publica la cadena. El surtido y el precio final pueden variar según la tienda o la ubicación seleccionada.',
      },
      {
        q: '¿Puedo comparar el precio por kilo o litro de los productos de Gadis?',
        a: 'Sí. Cuando Gadisline publica el precio de referencia, QuéFalta lo normaliza por kilo, litro o unidad para facilitar la comparación entre formatos. También puedes consultar el precio del envase y añadir el producto a una cesta compartida que todo el grupo actualiza en tiempo real.',
      },
    ],
  },
  {
    slug: 'froiz',
    name: 'Froiz',
    logo: '/stores/froiz.webp',
    title: 'Catálogo y ofertas de Froiz: más de 6.800 productos | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Froiz, con más de 6.800 productos: precios, imágenes, categorías, formatos y promociones. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 6.800 productos con imágenes, categorías, precios y promociones en cuatro comunidades.',
    intro:
      'QuéFalta incluye más de 6.800 productos del catálogo online de Froiz con su precio, imagen, formato y categoría. Puedes consultar las promociones publicadas por la cadena y añadir los productos a una lista compartida si compras en alguna de sus zonas de cobertura.',
    datos: [
      'Más de 6.800 productos publicados del catálogo online de Froiz.',
      'Imágenes, categorías, formatos, precios y precio por unidad de medida cuando está disponible.',
      'Promociones y novedades identificadas a partir de la información pública de la cadena.',
      'Disponible en Galicia, Castilla y León, Castilla-La Mancha y Madrid.',
    ],
    faqs: [
      {
        q: '¿En qué zonas aparece Froiz en QuéFalta?',
        a: 'Froiz aparece para usuarios de Galicia, Castilla y León, Castilla-La Mancha y Madrid. QuéFalta incluye más de 6.800 productos de su catálogo online con imagen, categoría, formato y precio. La disponibilidad y el importe final pueden variar según el establecimiento o la zona de compra.',
      },
      {
        q: '¿Qué información muestra QuéFalta de los productos de Froiz?',
        a: 'Puedes consultar el nombre, la imagen, la categoría, el formato y el precio de cada producto, además del precio por unidad de medida cuando Froiz lo publica. La app también identifica promociones y novedades y permite añadir cada artículo a una lista compartida en tiempo real.',
      },
    ],
  },
  {
    slug: 'ahorramas',
    name: 'Ahorramás',
    logo: '/stores/ahorramas.webp',
    title: 'Catálogo y ofertas de Ahorramás: más de 7.400 productos | QuéFalta',
    description:
      'Consulta gratis en la web el catálogo de Ahorramás, con más de 7.400 productos: precios, formatos, precio por unidad y ofertas. Y haz tu lista compartida, gratis.',
    summary:
      'Más de 7.400 productos con precios, formatos y promociones para Madrid y las dos Castillas.',
    intro:
      'QuéFalta incluye más de 7.400 productos del supermercado online de Ahorramás con su precio, imagen, formato y marca. Consulta las promociones publicadas por la cadena y prepara una cesta compartida si compras en Madrid, Castilla-La Mancha o Castilla y León.',
    datos: [
      'Más de 7.400 productos publicados del supermercado online de Ahorramás.',
      'Precio, imagen, marca, formato y precio por kilo, litro o unidad cuando está disponible.',
      'Promociones vigentes identificadas a partir de la información publicada por la cadena.',
      'Disponible en Madrid, Castilla-La Mancha y Castilla y León; surtido y precios orientativos según la zona.',
    ],
    faqs: [
      {
        q: '¿Dónde está disponible Ahorramás en QuéFalta?',
        a: 'QuéFalta muestra Ahorramás a los usuarios de Madrid, Castilla-La Mancha y Castilla y León. El catálogo incluye más de 7.400 productos de su supermercado online con imagen, formato, marca y precio. El surtido y el importe final pueden variar según la tienda o el código postal.',
      },
      {
        q: '¿Qué ofertas de Ahorramás aparecen en QuéFalta?',
        a: 'QuéFalta incorpora las promociones que Ahorramás publica en su catálogo online, junto con el precio actual y el precio por unidad de medida cuando están disponibles. Las condiciones y fechas pueden cambiar, por lo que el precio final es siempre el que indique la cadena al comprar.',
      },
    ],
  },
  {
    slug: 'bm',
    name: 'BM',
    logo: '/stores/bm.webp',
    title: 'Catálogo y ofertas de BM Supermercados por zona | QuéFalta',
    description:
      'Consulta el catálogo de BM en QuéFalta: productos, precios y ofertas de la zona de referencia de tu código postal. Prepara tu lista de la compra compartida.',
    summary:
      'Catálogo y promociones por zona, con precios de referencia según la provincia de tu código postal.',
    intro:
      'QuéFalta te permite consultar los productos de BM con su imagen, formato y precio, y añadirlos a una lista de la compra compartida. La app utiliza tu código postal para mostrar el catálogo y las promociones de la zona de referencia de tu provincia, dentro de la cobertura disponible.',
    datos: [
      'Catálogo con imágenes, formatos, precios y precio por unidad de medida cuando está disponible.',
      'Surtido y promociones de la zona de referencia asociada a la provincia de tu código postal.',
      'Disponible para códigos postales de Araba/Álava, Bizkaia, Gipuzkoa, Cantabria, Navarra, La Rioja y Madrid.',
      'Ofertas con sus condiciones cuando BM las publica; el precio final puede variar en el establecimiento.',
    ],
    faqs: [
      {
        q: '¿Dónde está disponible BM en QuéFalta?',
        a: 'BM está disponible para códigos postales de Araba/Álava, Bizkaia, Gipuzkoa, Cantabria, Navarra, La Rioja y Madrid. La app muestra el catálogo de una zona de referencia de cada provincia; esto no garantiza que BM ofrezca entrega a domicilio en todos esos códigos postales.',
      },
      {
        q: '¿Los precios de BM corresponden a mi tienda?',
        a: 'QuéFalta utiliza el código postal de tu perfil para seleccionar la zona de referencia de tu provincia. Los productos, precios y ofertas corresponden a esa zona y pueden variar respecto a tu tienda concreta. Puedes usarlos para estimar el total de tu lista compartida antes de comprar.',
      },
    ],
  },
  {
    slug: 'eljamon',
    name: 'El Jamón',
    logo: '/stores/eljamon.webp',
    title: 'Catálogo y ofertas de Supermercados El Jamón | QuéFalta',
    description:
      'Consulta productos, precios y promociones de Supermercados El Jamón en QuéFalta. Catálogo de referencia para Andalucía y lista de la compra compartida.',
    summary:
      'Catálogo común de referencia para Andalucía, con precios, formatos y promociones de la tienda online.',
    intro:
      'QuéFalta incluye el catálogo de Supermercados El Jamón para los usuarios de Andalucía. Consulta productos con su imagen, marca, formato y precio, revisa las promociones publicadas por la cadena y añádelos a una lista compartida para organizar la compra con tu grupo.',
    datos: [
      'Productos organizados por categorías, con imagen, marca, formato y precio.',
      'Precio por kilo, litro o unidad cuando la cadena lo publica.',
      'Promociones y novedades identificadas a partir del catálogo online de El Jamón.',
      'Catálogo común de referencia de recogida en tienda para Andalucía; el surtido y el precio final pueden variar en cada establecimiento.',
    ],
    faqs: [
      {
        q: '¿Dónde aparece El Jamón en QuéFalta?',
        a: 'El Jamón aparece para los usuarios de Andalucía. QuéFalta muestra un catálogo común de referencia procedente de la modalidad de recogida en tienda de su supermercado online. Puedes consultar sus productos y preparar una lista compartida, teniendo en cuenta que el surtido y los precios pueden variar en tu establecimiento.',
      },
      {
        q: '¿Qué información puedo consultar de los productos de El Jamón?',
        a: 'Puedes consultar el nombre, la marca, la imagen, el formato y el precio, además del precio por kilo, litro o unidad y las promociones cuando están disponibles. La ficha depende de la información que publique El Jamón; no todos los productos incluyen ingredientes, alérgenos o valores nutricionales.',
      },
    ],
  },
  // Hiperber está en la web pero todavía no en la app publicada: sus textos
  // hablan solo de la web (regla de oro de arriba).
  {
    slug: 'hiperber',
    name: 'Hiperber',
    /** Solo en la web: sin frases sobre la app (supermercados/[store] e índice). */
    webOnly: true,
    logo: '/stores/hiperber.webp',
    title: 'Catálogo y ofertas de Hiperber en Alicante | QuéFalta',
    description:
      'Consulta gratis el catálogo de Hiperber, el supermercado de Elche: unos 7.000 productos de su tienda online con precio, formato, precio por kilo y ofertas.',
    summary:
      'Unos 7.000 productos de su tienda online, con precios y ofertas del centro de Elche o de Paiporta según tu código postal.',
    intro:
      'Hiperber es una cadena de supermercados nacida en Elche con tiendas en la provincia de Alicante. En la web de QuéFalta puedes consultar unos 7.000 productos de su tienda online, con su precio, formato y precio por kilo o litro, ver sus ofertas y comparar cada producto con el resto de supermercados de tu zona.',
    datos: [
      'Unos 7.000 productos de la tienda online de Hiperber, con imagen, marca, formato y precio.',
      'Precios y ofertas del centro online de Elche; con un código postal de Valencia, los del centro de Paiporta.',
      'Ofertas con su precio anterior y promociones por unidades («2ª unidad», «3x2»), con las condiciones que publica la cadena.',
      'Ingredientes, alérgenos y valores nutricionales solo en los productos en los que Hiperber los publica.',
    ],
    faqs: [
      {
        q: '¿Los precios de Hiperber son los de mi tienda?',
        a: 'Son los de la tienda online de Hiperber, que publica un catálogo por centro. QuéFalta muestra el del centro de Elche y, para códigos postales de la provincia de Valencia, el de Paiporta. El surtido y el precio pueden cambiar en cada tienda física, así que el importe final es el que indique Hiperber al comprar.',
      },
      {
        q: '¿Qué ofertas de Hiperber aparecen en QuéFalta?',
        a: 'Las que Hiperber publica en su tienda online: descuentos directos con el precio anterior y promociones por unidades, como la segunda unidad con descuento o «lleve 3 y pague 2». En las promociones por unidades el precio que se muestra es el de una unidad suelta; el ahorro depende de comprar las unidades que pide la oferta.',
      },
    ],
  },
];
