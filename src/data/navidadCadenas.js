// Serie «Todos los [producto] de [cadena]» (/noticias/navidad/<producto>-<cadena>/).
// Cada página lista TODO el surtido de un producto de Navidad en una cadena,
// leído del catálogo al compilar. Los filtros son más amplios que los de
// /precios/ (allí se compara el producto clásico; aquí entra todo el surtido:
// sabores, formatos grandes…), pero dejan fuera lo que no es el producto
// (helados, postres, lotes, platos preparados).

export const CADENAS_NAVIDAD = ['mercadona', 'carrefour', 'dia', 'eroski', 'consum'];

// Una página necesita al menos esta cantidad de productos para publicarse.
export const MIN_PRODUCTOS = 4;

// Marca propia de cada cadena, para contar cuántos productos son de marca blanca.
export const MARCA_PROPIA = {
  mercadona: { nombre: 'Hacendado', re: /\b(hacendado)\b/ },
  carrefour: { nombre: 'Carrefour', re: /\bcarrefour\b/ },
  dia: { nombre: 'Dia', re: /\b(dia|delicious)\b/ },
  eroski: { nombre: 'Eroski', re: /\b(eroski|seleqtia)\b/ },
  consum: { nombre: 'Consum', re: /\b(consum|mmm)\b/ },
};

export const PRODUCTOS_NAVIDAD = [
  {
    slug: 'turrones',
    plural: 'turrones',
    singular: 'turrón',
    articulo: 'donde-comprar-turron-mas-barato',
    imagen: { src: '/noticias/img/turron.webp', alt: 'Porciones de turrón blando y de turrón duro con almendras sobre una tabla de madera' },
    queries: ['turron', 'turron blando', 'turron duro', 'turron chocolate', 'turron jijona', 'turron alicante'],
    must: ['turron'],
    not: ['helado', 'helados', 'postre', 'natillas', 'yogur', 'flan', 'mousse', 'tarta', 'lote', 'cesta', 'infusion', 'licor', 'crema', 'galleta', 'galletas', 'cereales', 'barrita', 'congelado', 'cheesecake', 'rellenas', 'bombones'],
    unit: 'kg',
    range: [3, 150],
  },
  {
    slug: 'polvorones-y-mantecados',
    plural: 'polvorones y mantecados',
    singular: 'polvorón o mantecado',
    articulo: 'donde-comprar-polvorones-mas-baratos',
    imagen: { src: '/noticias/img/polvorones.webp', alt: 'Plato de polvorones espolvoreados con azúcar glas junto a polvorones envueltos en papel' },
    queries: ['polvorones', 'mantecados', 'polvoron', 'mantecado'],
    any: ['polvoron', 'mantecad'],
    must: [],
    not: ['helado', 'helados', 'tarta', 'lote', 'cesta', 'galleta', 'galletas', 'turron', 'infusion', 'yogur', 'cerdo', 'iberico', 'jamon', 'manteca', 'mantecadas', 'hojaldres', 'speculoos'],
    unit: 'kg',
    range: [3, 60],
  },
  {
    slug: 'panettones',
    plural: 'panettones',
    singular: 'panettone',
    articulo: 'donde-comprar-panettone-mas-barato',
    imagen: { src: '/noticias/img/panettone.webp', alt: 'Panettone entero con una porción cortada sobre una tabla de madera con adornos navideños' },
    queries: ['panettone', 'panetone'],
    must: ['panet'],
    not: ['infusion', 'turron', 'helado', 'yogur', 'galleta', 'galletas', 'te', 'aroma'],
    unit: 'kg',
    range: [3, 80],
  },
  {
    slug: 'cavas',
    plural: 'cavas',
    singular: 'cava',
    articulo: 'donde-comprar-cava-mas-barato',
    imagen: { src: '/noticias/img/cava.webp', alt: 'Botella de cava junto a dos copas flauta con burbujas y uvas blancas sobre una mesa de madera con luces navideñas al fondo' },
    queries: ['cava', 'cava brut', 'cava semiseco', 'cava brut nature', 'cava rosado'],
    must: ['cava'],
    not: ['sorbete', 'helado', 'vinagre', 'gelatina', 'lote', 'cesta', 'copa', 'copas', 'cubitera', 'salsa'],
    unit: 'l',
    range: [2, 120],
  },
  {
    slug: 'langostinos',
    plural: 'langostinos',
    singular: 'langostino',
    articulo: 'donde-comprar-langostinos-mas-baratos',
    imagen: { src: '/noticias/img/langostinos.webp', alt: 'Fuente blanca de langostinos cocidos enteros sobre hielo picado con gajos de limón y perejil en una mesa navideña' },
    queries: ['langostino', 'langostinos', 'langostino cocido', 'langostino crudo', 'langostino pelado'],
    must: ['langostino'],
    not: ['ensaladilla', 'tallarines', 'fideos', 'pizza', 'arroz', 'paella', 'croquetas', 'empanadillas', 'ensalada', 'sucedaneo', 'gyozas', 'gyoza', 'dim', 'wok', 'salteado', 'tempura', 'rebozado', 'rebozados', 'gabardina', 'cocktail', 'coctel', 'surimi', 'sopa', 'crema', 'caldo', 'fumet', 'patatas', 'snack', 'chips', 'twister', 'ajillo', 'ajo', 'salsa'],
    unit: 'kg',
    range: [5, 120],
  },
];

export const PRODUCTO_NAVIDAD = Object.fromEntries(PRODUCTOS_NAVIDAD.map((p) => [p.slug, p]));

export const urlNavidad = (producto, cadena) => `/noticias/navidad/${producto}-${cadena}/`;
