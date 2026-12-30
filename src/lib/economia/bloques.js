// Categorías de Noticias, en el orden en que se muestran. Cada artículo
// (src/content/economia/*.mdx) lleva una en `bloque`, y su URL es
// /noticias/<slug de la categoría>/<fichero>/.
// 2026-12-09: se retiraron los artículos de finanzas personales sin relación con
// la compra (lista en docs/noticias-retiradas/LISTA.txt; el Worker les da 410) y
// las noticias pasaron de /noticias/economia-explicada/ a su categoría (301).
export const BLOQUES = [
  { id: 'supermercados', slug: 'supermercados', nombre: 'Supermercados', intro: 'Aperturas, folletos, catálogos y novedades de cada cadena.' },
  { id: 'comparativas', slug: 'donde-comprar-mas-barato', nombre: '¿Dónde es más barato?', intro: 'El mismo producto, comparado en todos los supermercados.' },
  { id: 'consejos', slug: 'consejos-de-compra', nombre: 'Consejos de compra', intro: 'Trucos para pagar menos y comprar mejor en el súper.' },
  { id: 'economia', slug: 'economia-explicada', nombre: 'Economía explicada', intro: 'IPC, inflación e impuestos: por qué sube lo que compras.' },
];
const POR_ID = new Map(BLOQUES.map((b) => [b.id, b]));
export const bloquePorId = (id) => POR_ID.get(id);

/** Portada de una categoría: /noticias/<slug>/. */
export const urlBloque = (id) => `/noticias/${POR_ID.get(id).slug}/`;

/** URL de un artículo. Recibe la entrada de la colección o (id, bloque). */
export const urlArticulo = (a, bloque) => {
  const id = typeof a === 'string' ? a : a.id;
  const b = typeof a === 'string' ? bloque : a.data.bloque;
  if (!POR_ID.has(b)) throw new Error(`urlArticulo: categoría desconocida «${b}» para ${id}`);
  return `${urlBloque(b)}${id}/`;
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** '2026-11-26' → '26 nov 2026'. */
export const fechaCorta = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
};

/** Lecturas relacionadas a mano (por tema, no por bloque). Si un artículo no
    está aquí, se usan los de su mismo bloque. */
export const RELACIONADOS = {
  'compra-semanal-carrefour': ['como-ahorrar-en-la-compra', 'marcas-blancas', 'segunda-unidad-70-descuento-supermercado', 'donde-comprar-aceite-de-oliva-mas-barato'],
  'que-es-el-ipc': ['que-es-la-inflacion', 'inflacion-subyacente', 'poder-adquisitivo'],
  'que-es-la-inflacion': ['que-es-el-ipc', 'inflacion-subyacente', 'por-que-suben-los-alimentos', 'reduflacion'],
  'inflacion-subyacente': ['que-es-el-ipc', 'que-es-la-inflacion'],
  'poder-adquisitivo': ['que-es-el-ipc', 'que-es-la-inflacion'],
  'por-que-suben-los-alimentos': ['iva-de-los-alimentos', 'reduflacion', 'marcas-blancas', 'como-ahorrar-en-la-compra'],
  'iva-de-los-alimentos': ['por-que-suben-los-alimentos', 'que-es-el-ipc', 'como-ahorrar-en-la-compra'],
  'reduflacion': ['por-que-suben-los-alimentos', 'marcas-blancas', 'como-ahorrar-en-la-compra'],
  'marcas-blancas': ['como-ahorrar-en-la-compra', 'reduflacion'],
  'como-ahorrar-en-la-compra': ['marcas-blancas', 'por-que-suben-los-alimentos'],
  'donde-comprar-turron-mas-barato': ['donde-comprar-polvorones-mas-baratos', 'donde-comprar-mazapan-mas-barato', 'donde-comprar-panettone-mas-barato', 'que-supermercado-es-mas-barato-en-navidad'],
  'donde-comprar-polvorones-mas-baratos': ['donde-comprar-turron-mas-barato', 'donde-comprar-mazapan-mas-barato', 'donde-comprar-panettone-mas-barato', 'como-ahorrar-en-la-compra'],
  'donde-comprar-mazapan-mas-barato': ['donde-comprar-turron-mas-barato', 'donde-comprar-polvorones-mas-baratos', 'donde-comprar-panettone-mas-barato', 'como-ahorrar-en-la-compra'],
  'donde-comprar-huevos-mas-baratos': ['donde-comprar-aceite-de-oliva-mas-barato', 'donde-comprar-leche-mas-barata', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-aceite-de-oliva-mas-barato': ['donde-comprar-leche-mas-barata', 'donde-comprar-cafe-molido-mas-barato', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-leche-mas-barata': ['donde-comprar-cafe-molido-mas-barato', 'donde-comprar-pechuga-de-pollo-mas-barata', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-cafe-molido-mas-barato': ['donde-comprar-pechuga-de-pollo-mas-barata', 'donde-comprar-tomate-frito-mas-barato', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-pechuga-de-pollo-mas-barata': ['donde-comprar-tomate-frito-mas-barato', 'donde-comprar-arroz-mas-barato', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-tomate-frito-mas-barato': ['donde-comprar-arroz-mas-barato', 'donde-comprar-atun-mas-barato', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-arroz-mas-barato': ['donde-comprar-atun-mas-barato', 'donde-comprar-mantequilla-mas-barata', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-atun-mas-barato': ['donde-comprar-mantequilla-mas-barata', 'donde-comprar-legumbres-mas-baratas', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-mantequilla-mas-barata': ['donde-comprar-legumbres-mas-baratas', 'donde-comprar-huevos-mas-baratos', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-legumbres-mas-baratas': ['donde-comprar-huevos-mas-baratos', 'donde-comprar-aceite-de-oliva-mas-barato', 'como-ahorrar-en-la-compra', 'marcas-blancas'],
  'donde-comprar-panettone-mas-barato': ['donde-comprar-turron-mas-barato', 'donde-comprar-polvorones-mas-baratos', 'donde-comprar-mazapan-mas-barato', 'que-supermercado-es-mas-barato-en-navidad'],
  'supermercados-abiertos-nochebuena-navidad-nochevieja-2026': ['mercadona-horario-nochebuena-nochevieja-2026', 'consum-horario-nochebuena-nochevieja-2026', 'el-corte-ingles-hipercor-horario-nochebuena-nochevieja-2026', 'precio-cordero-lechal-cochinillo-supermercado'],
  'precio-cordero-lechal-cochinillo-supermercado': ['donde-comprar-langostinos-mas-baratos', 'donde-comprar-cava-mas-barato', 'supermercados-abiertos-nochebuena-navidad-nochevieja-2026', 'guardar-sobras-cena-navidad'],
  'donde-comprar-uvas-de-la-suerte-mas-baratas': ['donde-comprar-cava-mas-barato', 'supermercados-abiertos-nochebuena-navidad-nochevieja-2026', 'donde-comprar-roscon-de-reyes-mas-barato', 'donde-comprar-turron-mas-barato'],
  'donde-comprar-roscon-de-reyes-mas-barato': ['donde-comprar-panettone-mas-barato', 'donde-comprar-turron-mas-barato', 'donde-comprar-uvas-de-la-suerte-mas-baratas', 'como-ahorrar-en-la-compra'],
  // Platos preparados (2026-12-18).
  // Navidad: guías de compra y menú (2026-12-18).
  'que-supermercado-es-mas-barato-en-navidad': ['donde-comprar-mas-barato-en-navidad', 'comida-de-navidad-barata', 'donde-comprar-turron-mas-barato', 'donde-comprar-langostinos-mas-baratos'],
  'donde-comprar-mas-barato-en-navidad': ['que-supermercado-es-mas-barato-en-navidad', 'comida-de-navidad-barata', 'supermercados-abiertos-nochebuena-navidad-nochevieja-2026', 'precio-cordero-lechal-cochinillo-supermercado'],
  'comida-de-navidad-barata': ['que-cocinar-en-navidad', 'platos-preparados-navidad', 'que-supermercado-es-mas-barato-en-navidad', 'guardar-sobras-cena-navidad'],
  'que-cocinar-en-navidad': ['comida-de-navidad-barata', 'platos-preparados-navidad', 'precio-cordero-lechal-cochinillo-supermercado', 'alergenos-etiquetas-compra-navidad'],
  'platos-preparados-navidad': ['comida-de-navidad-barata', 'mercadona-listo-para-comer-navidad-2026-precios', 'platos-preparados-supermercado-mas-barato', 'que-cocinar-en-navidad'],
  'platos-preparados-supermercado-mas-barato': ['donde-comprar-tortilla-de-patata-mas-barata', 'donde-comprar-lasana-canelones-mas-baratos', 'donde-comprar-ensaladilla-rusa-mas-barata', 'como-ahorrar-en-la-compra'],
  'donde-comprar-tortilla-de-patata-mas-barata': ['platos-preparados-supermercado-mas-barato', 'donde-comprar-lasana-canelones-mas-baratos', 'donde-comprar-croquetas-de-jamon-mas-baratas', 'marcas-blancas'],
  'donde-comprar-lasana-canelones-mas-baratos': ['platos-preparados-supermercado-mas-barato', 'donde-comprar-croquetas-de-jamon-mas-baratas', 'donde-comprar-ensaladilla-rusa-mas-barata', 'marcas-blancas'],
  'donde-comprar-croquetas-de-jamon-mas-baratas': ['platos-preparados-supermercado-mas-barato', 'donde-comprar-ensaladilla-rusa-mas-barata', 'donde-comprar-pollo-asado-paella-mas-baratos', 'marcas-blancas'],
  'donde-comprar-ensaladilla-rusa-mas-barata': ['platos-preparados-supermercado-mas-barato', 'donde-comprar-pollo-asado-paella-mas-baratos', 'donde-comprar-pizza-mas-barata', 'marcas-blancas'],
  'donde-comprar-pollo-asado-paella-mas-baratos': ['platos-preparados-supermercado-mas-barato', 'donde-comprar-pizza-mas-barata', 'donde-comprar-sushi-mas-barato', 'marcas-blancas'],
  'donde-comprar-pizza-mas-barata': ['platos-preparados-supermercado-mas-barato', 'donde-comprar-sushi-mas-barato', 'donde-comprar-tortilla-de-patata-mas-barata', 'marcas-blancas'],
  'donde-comprar-sushi-mas-barato': ['platos-preparados-supermercado-mas-barato', 'donde-comprar-tortilla-de-patata-mas-barata', 'donde-comprar-lasana-canelones-mas-baratos', 'marcas-blancas'],
};

/** Cuadro de enlace al comparador al final de los artículos de la cesta. */
export const CTA_PRECIOS = {
  'donde-comprar-huevos-mas-baratos': { texto: 'Mira el precio de los huevos en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/huevos/', label: 'Ver la tabla de precios' },
  'donde-comprar-aceite-de-oliva-mas-barato': { texto: 'Mira el precio del aceite de oliva en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/aceite-de-oliva-virgen-extra/', label: 'Ver la tabla de precios' },
  'donde-comprar-leche-mas-barata': { texto: 'Mira el precio de la leche en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/leche-entera/', label: 'Ver la tabla de precios' },
  'donde-comprar-cafe-molido-mas-barato': { texto: 'Mira el precio del café molido en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/cafe-molido/', label: 'Ver la tabla de precios' },
  'donde-comprar-pechuga-de-pollo-mas-barata': { texto: 'Mira el precio de la pechuga de pollo en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/pechuga-de-pollo/', label: 'Ver la tabla de precios' },
  'donde-comprar-tomate-frito-mas-barato': { texto: 'Mira el precio del tomate frito en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/tomate-frito/', label: 'Ver la tabla de precios' },
  'donde-comprar-arroz-mas-barato': { texto: 'Mira el precio del arroz en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/arroz-redondo/', label: 'Ver la tabla de precios' },
  'donde-comprar-atun-mas-barato': { texto: 'Mira el precio del atún en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/atun-en-aceite/', label: 'Ver la tabla de precios' },
  'donde-comprar-mantequilla-mas-barata': { texto: 'Mira el precio de la mantequilla en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/mantequilla/', label: 'Ver la tabla de precios' },
  'precio-cordero-lechal-cochinillo-supermercado': { texto: 'Mira el precio de la pierna de cordero lechal en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/pierna-cordero-lechal/', label: 'Ver la tabla de precios' },
  'donde-comprar-uvas-de-la-suerte-mas-baratas': { texto: 'Mira el precio de las uvas de la suerte en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/uvas-de-la-suerte/', label: 'Ver la tabla de precios' },
  'donde-comprar-roscon-de-reyes-mas-barato': { texto: 'Mira el precio del roscón de Reyes en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/roscon-de-reyes/', label: 'Ver la tabla de precios' },
  'donde-comprar-tortilla-de-patata-mas-barata': { texto: 'Mira el precio de la tortilla de patata en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/tortilla-de-patata/', label: 'Ver la tabla de precios' },
  'donde-comprar-lasana-canelones-mas-baratos': { texto: 'Mira el precio de la lasaña de carne en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/lasana-de-carne/', label: 'Ver la tabla de precios' },
  'donde-comprar-croquetas-de-jamon-mas-baratas': { texto: 'Mira el precio de las croquetas de jamón en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/croquetas-de-jamon/', label: 'Ver la tabla de precios' },
  'donde-comprar-ensaladilla-rusa-mas-barata': { texto: 'Mira el precio de la ensaladilla rusa en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/ensaladilla-rusa/', label: 'Ver la tabla de precios' },
  'donde-comprar-pollo-asado-paella-mas-baratos': { texto: 'Mira el precio del pollo asado en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/pollo-asado/', label: 'Ver la tabla de precios' },
  'donde-comprar-pizza-mas-barata': { texto: 'Mira el precio de la pizza barbacoa en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/pizza-barbacoa/', label: 'Ver la tabla de precios' },
  'donde-comprar-sushi-mas-barato': { texto: 'Mira el precio del sushi en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/sushi/', label: 'Ver la tabla de precios' },
  'que-supermercado-es-mas-barato-en-navidad': { texto: 'Compara el precio por kilo de cada producto de Navidad en tu supermercado.', href: '/precios/', label: 'Ver precios por producto' },
  'donde-comprar-mas-barato-en-navidad': { texto: 'Mira el precio del jamón serrano en lonchas en cada supermercado.', href: '/precios/jamon-serrano/', label: 'Ver precios del jamón serrano' },
  'comida-de-navidad-barata': { texto: 'Mira el precio del solomillo de cerdo en cada supermercado.', href: '/precios/solomillo-de-cerdo/', label: 'Ver precios del solomillo' },
  'que-cocinar-en-navidad': { texto: 'Mira el precio del salmón ahumado en cada supermercado.', href: '/precios/salmon-ahumado/', label: 'Ver precios del salmón ahumado' },
  'platos-preparados-navidad': { texto: 'Compara el precio por kilo de cualquier plato preparado en tu supermercado.', href: '/precios/', label: 'Ver precios por producto' },
  'platos-preparados-supermercado-mas-barato': { texto: 'Compara el precio por kilo de cualquier plato preparado en tu supermercado.', href: '/precios/', label: 'Ver precios por producto' },
  'donde-comprar-legumbres-mas-baratas': { texto: 'Mira el precio de las lentejas en cada supermercado, con formatos, marcas y su evolución.', href: '/precios/lentejas/', label: 'Ver la tabla de precios' },
  'lidl-ordes-apertura-diciembre-2026': { texto: 'Explora el catálogo de Lidl y compara sus precios con los de otros supermercados.', href: '/supermercados/lidl/', label: 'Ver el catálogo de Lidl' },
  'carrefour-navidad-2026-promociones-platos-preparados': { texto: 'Explora el catálogo de Carrefour y compara sus precios con los de otros supermercados.', href: '/supermercados/carrefour/', label: 'Ver el catálogo de Carrefour' },
  'aldi-precios-noviembre-2026-sin-frescos': { texto: 'Explora el catálogo de Aldi y compara sus precios con los de otros supermercados.', href: '/supermercados/aldi/', label: 'Ver el catálogo de Aldi' },
  'ipc-noviembre-2026-precio-compra-supermercado': { texto: 'Comprueba cuánto cuestan hoy los productos básicos en cada supermercado.', href: '/precios/', label: 'Ver precios de la cesta' },
  'segunda-unidad-70-descuento-supermercado': { texto: 'Compara el precio por kilo o litro en el catálogo de cada supermercado.', href: '/supermercados/', label: 'Ver los supermercados' },
  'por-que-suben-los-alimentos': { texto: 'Mira cuánto cuestan hoy leche, huevos, aceite o pan en cada supermercado.', href: '/precios/', label: 'Ver precios de la cesta' },
  'iva-de-los-alimentos': { texto: 'Compara lo que pagas por los básicos en cada supermercado.', href: '/precios/', label: 'Ver precios de la cesta' },
  'reduflacion': { texto: 'Busca un producto y compara su precio por kilo o por litro en cada cadena.', href: '/buscar/', label: 'Buscar un producto' },
  'marcas-blancas': { texto: 'Compara la marca blanca con la de marca, por kilo, en cada supermercado.', href: '/buscar/', label: 'Buscar un producto' },
  'que-es-el-ipc': { texto: 'El IPC es una media. Mira cuánto cuesta hoy tu cesta, producto a producto.', href: '/precios/', label: 'Ver precios de la cesta' },
  'que-es-la-inflacion': { texto: 'Comprueba los precios reales de los básicos en cada supermercado.', href: '/precios/', label: 'Ver precios de la cesta' },
  'poder-adquisitivo': { texto: 'Parte de lo que pierdes se recupera comprando donde es más barato.', href: '/buscar/', label: 'Comparar precios' },
};
