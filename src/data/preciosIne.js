// Serie oficial del IPC (INE, base 2025, ECOICOP v2) más cercana a cada
// producto de /precios/: «Índices nacionales de subclases», variación anual.
// Tabla 76128 del INE. Se muestra con su nombre oficial para que quede claro
// que mide toda la subclase (p. ej. «Aceites vegetales»), no solo el producto.
// Sin entrada → la página no lleva el apartado de evolución. Comprobar los
// códigos si el INE cambia de base (ver src/lib/macro.js).

const S = (codigo, nombre) => ({ codigo, nombre });

const CEREALES = S('IPC291586', 'Cereales');
const PASTA = S('IPC291598', 'Macarrones, tallarines, cuscús y pastas alimenticias similares');
const PANADERIA = S('IPC291594', 'Pan y productos de panadería');
const ACEITES = S('IPC291662', 'Aceites vegetales');
const REFRESCOS = S('IPC291450', 'Refrescos');
const CONFITERIA = S('IPC291746', 'Otros productos de confitería y postres');
const CHOCOLATE = S('IPC291738', 'Chocolate, cacao y productos alimenticios a base de cacao');
const VINO = S('IPC291458', 'Vino de uva');

export const PRECIOS_INE = {
  'leche-entera': S('IPC291642', 'Leche entera'),
  'leche-semidesnatada': S('IPC292210', 'Leche desnatada y semidesnatada'),
  huevos: S('IPC291438', 'Huevos'),
  'yogur-natural': S('IPC291654', 'Yogur y productos similares'),
  mantequilla: S('IPC291666', 'Mantequilla y otros aceites y grasas derivados de la leche'),
  'queso-rallado': S('IPC291434', 'Queso'),
  'aceite-de-oliva-virgen-extra': ACEITES,
  'aceite-de-girasol': ACEITES,
  'arroz-redondo': CEREALES,
  macarrones: PASTA,
  espaguetis: PASTA,
  'tomate-frito': S('IPC291754', 'Sal, condimentos y salsas'),
  'atun-en-aceite': S('IPC291630', 'Preparados de pescado'),
  'galletas-maria': PANADERIA,
  'cafe-molido': S('IPC291766', 'Café y sucedáneos de café'),
  'cacao-soluble': CHOCOLATE,
  azucar: S('IPC291730', 'Azúcar de caña y azúcar de remolacha'),
  'harina-de-trigo': S('IPC291590', 'Harina de cereales'),
  'garbanzos-cocidos': S('IPC291726', 'Hortalizas, tubérculos y legumbres, molidos y en otras preparaciones'),
  lentejas: S('IPC291718', 'Legumbres secas'),
  'pan-de-molde': PANADERIA,
  'jamon-cocido': S('IPC291618', 'Preparados de carne y despojos'),
  'pechuga-de-pollo': S('IPC291606', 'Carne, fresca, refrigerada o congelada'),
  platanos: S('IPC291670', 'Frutas tropicales, dátiles e higos'),
  patatas: S('IPC291714', 'Patatas y otros tubérculos'),
  'agua-mineral': S('IPC291774', 'Agua'),
  'coca-cola': REFRESCOS,
  'refresco-de-cola': REFRESCOS,
  cerveza: S('IPC291782', 'Cerveza'),
  'zumo-de-naranja': S('IPC291762', 'Zumos de frutas y hortalizas'),
  panettone: PANADERIA,
  polvorones: PANADERIA,
  'turron-blando': CONFITERIA,
  'turron-duro': CONFITERIA,
  mazapan: CONFITERIA,
  'turron-chocolate-crujiente': CHOCOLATE,
  'cava-brut': VINO,
  'cava-semiseco': VINO,
  'langostinos-cocidos': S('IPC291634', 'Marisco, vivo, fresco, refrigerado o congelado'),
};

/** Serie de referencia general para comparar: IPC de alimentos y bebidas no alcohólicas. */
export const INE_ALIMENTOS = S('IPC290754', 'Alimentos y bebidas no alcohólicas');
