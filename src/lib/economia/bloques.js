// Bloques de la sección «Economía explicada», en el orden en que se muestran.
export const BLOQUES = [
  { id: 'precios', nombre: 'Precios e inflación', intro: 'Por qué sube lo que compras y cómo defenderte.' },
  { id: 'tipos', nombre: 'Tipos, euríbor y economía', intro: 'Los indicadores que mueven tu hipoteca y tus ahorros.' },
  { id: 'ahorro', nombre: 'Ahorro y presupuesto', intro: 'Ordenar el dinero del mes para que sobre algo.' },
  { id: 'inversion', nombre: 'Hacer rendir el dinero', intro: 'Dónde poner lo que ahorras sin jugártela.' },
  { id: 'deudas', nombre: 'Deudas y vivienda', intro: 'Préstamos, hipotecas y alquiler con números.' },
];

export const BASE_ECONOMIA = '/noticias/economia-explicada/';
export const urlArticulo = (id) => `${BASE_ECONOMIA}${id}/`;

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** '2026-11-26' → '26 nov 2026'. */
export const fechaCorta = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
};

/** Lecturas relacionadas a mano (por tema, no por bloque). Si un artículo no
    está aquí, se usan los de su mismo bloque. */
export const RELACIONADOS = {
  'que-es-el-ipc': ['que-es-la-inflacion', 'inflacion-subyacente', 'poder-adquisitivo', 'subida-del-alquiler'],
  'que-es-la-inflacion': ['que-es-el-ipc', 'inflacion-subyacente', 'por-que-suben-los-alimentos', 'reduflacion'],
  'inflacion-subyacente': ['que-es-el-ipc', 'que-es-la-inflacion', 'tipos-de-interes-del-bce'],
  'poder-adquisitivo': ['que-es-el-ipc', 'que-es-la-inflacion', 'salario-bruto-a-neto'],
  'por-que-suben-los-alimentos': ['iva-de-los-alimentos', 'reduflacion', 'marcas-blancas', 'como-ahorrar-en-la-compra'],
  'iva-de-los-alimentos': ['por-que-suben-los-alimentos', 'que-es-el-ipc', 'como-ahorrar-en-la-compra'],
  'reduflacion': ['por-que-suben-los-alimentos', 'marcas-blancas', 'como-ahorrar-en-la-compra'],
  'marcas-blancas': ['como-ahorrar-en-la-compra', 'reduflacion', 'gastos-hormiga'],
  'como-ahorrar-en-la-compra': ['marcas-blancas', 'gastos-hormiga', 'presupuesto-familiar', 'por-que-suben-los-alimentos'],
  'que-es-el-euribor': ['euribor-y-tu-hipoteca', 'tipos-de-interes-del-bce', 'hipoteca-fija-o-variable'],
  'euribor-y-tu-hipoteca': ['que-es-el-euribor', 'hipoteca-fija-o-variable', 'amortizar-hipoteca-plazo-o-cuota'],
  'tipos-de-interes-del-bce': ['que-es-el-euribor', 'que-es-la-inflacion', 'cuentas-remuneradas'],
  'hipoteca-fija-o-variable': ['que-es-el-euribor', 'euribor-y-tu-hipoteca', 'gastos-de-comprar-vivienda', 'tae-y-tin'],
  'amortizar-hipoteca-plazo-o-cuota': ['euribor-y-tu-hipoteca', 'hipoteca-fija-o-variable', 'interes-compuesto'],
  'gastos-de-comprar-vivienda': ['alquilar-o-comprar', 'hipoteca-fija-o-variable', 'tae-y-tin'],
  'alquilar-o-comprar': ['gastos-de-comprar-vivienda', 'subida-del-alquiler', 'hipoteca-fija-o-variable'],
  'subida-del-alquiler': ['que-es-el-ipc', 'alquilar-o-comprar', 'poder-adquisitivo'],
  'tae-y-tin': ['prestamo-personal', 'tarjetas-revolving', 'cuentas-remuneradas'],
  'prestamo-personal': ['tae-y-tin', 'tarjetas-revolving', 'como-salir-de-deudas'],
  'tarjetas-revolving': ['tae-y-tin', 'como-salir-de-deudas', 'prestamo-personal'],
  'como-salir-de-deudas': ['tarjetas-revolving', 'presupuesto-familiar', 'prestamo-personal'],
  'presupuesto-familiar': ['regla-50-30-20', 'gastos-hormiga', 'como-ahorrar-dinero-cada-mes', 'fondo-de-emergencia'],
  'regla-50-30-20': ['presupuesto-familiar', 'como-ahorrar-dinero-cada-mes', 'gastos-hormiga'],
  'gastos-hormiga': ['presupuesto-familiar', 'como-ahorrar-dinero-cada-mes', 'como-ahorrar-en-la-compra'],
  'como-ahorrar-dinero-cada-mes': ['presupuesto-familiar', 'gastos-hormiga', 'fondo-de-emergencia', 'como-ahorrar-luz'],
  'como-ahorrar-luz': ['factura-de-la-luz-pvpc', 'como-ahorrar-dinero-cada-mes', 'gastos-hormiga'],
  'factura-de-la-luz-pvpc': ['como-ahorrar-luz', 'que-es-el-ipc', 'presupuesto-familiar'],
  'fondo-de-emergencia': ['cuentas-remuneradas', 'letras-del-tesoro', 'presupuesto-familiar', 'fondo-de-garantia-de-depositos'],
  'cuentas-remuneradas': ['deposito-o-cuenta-remunerada', 'fondo-de-garantia-de-depositos', 'como-tributan-los-ahorros', 'fondo-de-emergencia'],
  'deposito-o-cuenta-remunerada': ['cuentas-remuneradas', 'letras-del-tesoro', 'como-tributan-los-ahorros'],
  'fondo-de-garantia-de-depositos': ['cuentas-remuneradas', 'deposito-o-cuenta-remunerada', 'estafas-financieras'],
  'letras-del-tesoro': ['deuda-publica', 'deposito-o-cuenta-remunerada', 'como-tributan-los-ahorros'],
  'como-tributan-los-ahorros': ['letras-del-tesoro', 'fondos-indexados', 'cuentas-remuneradas', 'plan-de-pensiones'],
  'interes-compuesto': ['invertir-con-poco-dinero', 'fondos-indexados', 'cuentas-remuneradas'],
  'invertir-con-poco-dinero': ['interes-compuesto', 'fondos-indexados', 'diversificar-inversiones'],
  'fondos-indexados': ['que-es-un-etf', 'diversificar-inversiones', 'como-tributan-los-ahorros'],
  'que-es-un-etf': ['fondos-indexados', 'diversificar-inversiones', 'como-funciona-la-bolsa'],
  'como-funciona-la-bolsa': ['que-es-un-etf', 'fondos-indexados', 'diversificar-inversiones'],
  'diversificar-inversiones': ['fondos-indexados', 'que-es-un-etf', 'invertir-en-oro'],
  'invertir-en-oro': ['diversificar-inversiones', 'criptomonedas-riesgos', 'que-es-la-inflacion'],
  'criptomonedas-riesgos': ['estafas-financieras', 'diversificar-inversiones', 'invertir-en-oro'],
  'estafas-financieras': ['criptomonedas-riesgos', 'comisiones-bancarias', 'fondo-de-garantia-de-depositos'],
  'plan-de-pensiones': ['como-tributan-los-ahorros', 'fondos-indexados', 'salario-bruto-a-neto'],
  'salario-bruto-a-neto': ['poder-adquisitivo', 'plan-de-pensiones', 'presupuesto-familiar'],
  'comisiones-bancarias': ['cuentas-remuneradas', 'tae-y-tin', 'estafas-financieras'],
  'deuda-publica': ['letras-del-tesoro', 'prima-de-riesgo', 'tipos-de-interes-del-bce'],
  'prima-de-riesgo': ['deuda-publica', 'tipos-de-interes-del-bce', 'que-es-una-recesion'],
  'que-es-el-pib': ['que-es-una-recesion', 'estanflacion', 'que-es-la-inflacion'],
  'que-es-una-recesion': ['que-es-el-pib', 'estanflacion', 'tipos-de-interes-del-bce'],
  'estanflacion': ['que-es-una-recesion', 'que-es-la-inflacion', 'que-es-el-pib'],
  'donde-comprar-turron-mas-barato': ['donde-comprar-polvorones-mas-baratos', 'donde-comprar-mazapan-mas-barato', 'donde-comprar-panettone-mas-barato', 'como-ahorrar-en-la-compra'],
  'donde-comprar-polvorones-mas-baratos': ['donde-comprar-turron-mas-barato', 'donde-comprar-mazapan-mas-barato', 'donde-comprar-panettone-mas-barato', 'como-ahorrar-en-la-compra'],
  'donde-comprar-mazapan-mas-barato': ['donde-comprar-turron-mas-barato', 'donde-comprar-polvorones-mas-baratos', 'donde-comprar-panettone-mas-barato', 'como-ahorrar-en-la-compra'],
  'donde-comprar-panettone-mas-barato': ['donde-comprar-turron-mas-barato', 'donde-comprar-polvorones-mas-baratos', 'donde-comprar-mazapan-mas-barato', 'como-ahorrar-en-la-compra'],
};

/** Cuadro de enlace al comparador al final de los artículos de la cesta. */
export const CTA_PRECIOS = {
  'lidl-ordes-apertura-diciembre-2026': { texto: 'Explora el catálogo de Lidl y compara sus precios con los de otros supermercados.', href: '/supermercados/lidl/', label: 'Ver el catálogo de Lidl' },
  'carrefour-navidad-2026-promociones-platos-preparados': { texto: 'Explora el catálogo de Carrefour y compara sus precios con los de otros supermercados.', href: '/supermercados/carrefour/', label: 'Ver el catálogo de Carrefour' },
  'aldi-precios-noviembre-2026-sin-frescos': { texto: 'Explora el catálogo de Aldi y compara sus precios con los de otros supermercados.', href: '/supermercados/aldi/', label: 'Ver el catálogo de Aldi' },
  'ipc-noviembre-2026-precio-compra-supermercado': { texto: 'Comprueba cuánto cuestan hoy los productos básicos en cada supermercado.', href: '/precios/', label: 'Ver precios de la cesta' },
  'segunda-unidad-70-descuento-supermercado': { texto: 'Compara el precio por kilo o litro en el catálogo de cada supermercado.', href: '/supermercados/', label: 'Ver los supermercados' },
  'por-que-suben-los-alimentos': { texto: 'Mira cuánto cuestan hoy leche, huevos, aceite o pan en cada supermercado.', href: '/precios/', label: 'Ver precios de la cesta' },
  'iva-de-los-alimentos': { texto: 'Compara lo que pagas por los básicos en cada supermercado.', href: '/precios/', label: 'Ver precios de la cesta' },
  'reduflacion': { texto: 'Busca un producto y compara su precio por kilo o por litro en cada cadena.', href: '/buscar/', label: 'Buscar un producto' },
  'marcas-blancas': { texto: 'Compara la marca blanca con la de marca, por kilo, en cada supermercado.', href: '/buscar/', label: 'Buscar un producto' },
  'gastos-hormiga': { texto: 'La compra es el gasto pequeño que más se repite: mira dónde sale más barata.', href: '/supermercados/', label: 'Ver los supermercados' },
  'presupuesto-familiar': { texto: 'Ajusta la partida de la compra comparando precios entre supermercados.', href: '/precios/', label: 'Ver precios de la cesta' },
  'que-es-el-ipc': { texto: 'El IPC es una media. Mira cuánto cuesta hoy tu cesta, producto a producto.', href: '/precios/', label: 'Ver precios de la cesta' },
  'que-es-la-inflacion': { texto: 'Comprueba los precios reales de los básicos en cada supermercado.', href: '/precios/', label: 'Ver precios de la cesta' },
  'poder-adquisitivo': { texto: 'Parte de lo que pierdes se recupera comprando donde es más barato.', href: '/buscar/', label: 'Comparar precios' },
};
