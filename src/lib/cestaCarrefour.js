// Qué básicos compensa comprar en Carrefour esta semana. Sale de los mismos datos
// que /precios/ (loadPrecio): aquí no hay ninguna cifra escrita a mano.
import { loadPrecio } from './preciosSeo.js';
import { MARGEN } from './ctaCarrefour.js';
import { STORE_BY_KEY } from '../data/comparadorZonas.js';

// Se compara con las cadenas que hay en casi toda España, no con las regionales.
export const RIVALES = ['mercadona', 'lidl', 'dia', 'aldi', 'alcampo'];

/** Compra semanal de referencia. `cantidad` va en la unidad del producto (kg, l o ud). */
export const COMPRA_SEMANAL = [
  { slug: 'leche-semidesnatada', label: 'Leche semidesnatada', cantidad: 6, detalle: '6 l' },
  { slug: 'yogur-natural', label: 'Yogur natural', cantidad: 1, detalle: '1 kg' },
  { slug: 'huevos', label: 'Huevos', cantidad: 12, detalle: '12 uds.' },
  { slug: 'pan-de-molde', label: 'Pan de molde', cantidad: 0.5, detalle: '500 g' },
  { slug: 'pechuga-de-pollo', label: 'Pechuga de pollo', cantidad: 1, detalle: '1 kg' },
  { slug: 'jamon-cocido', label: 'Jamón cocido', cantidad: 0.2, detalle: '200 g' },
  { slug: 'patatas', label: 'Patatas', cantidad: 2, detalle: '2 kg' },
  { slug: 'platanos', label: 'Plátanos', cantidad: 1, detalle: '1 kg' },
  { slug: 'arroz-redondo', label: 'Arroz redondo', cantidad: 1, detalle: '1 kg' },
  { slug: 'macarrones', label: 'Macarrones', cantidad: 0.5, detalle: '500 g' },
  { slug: 'lentejas', label: 'Lentejas', cantidad: 0.5, detalle: '500 g' },
  { slug: 'tomate-frito', label: 'Tomate frito', cantidad: 0.4, detalle: '400 g' },
  { slug: 'atun-en-aceite', label: 'Atún en aceite', cantidad: 0.24, detalle: '3 latas' },
  { slug: 'aceite-de-oliva-virgen-extra', label: 'Aceite de oliva virgen extra', cantidad: 1, detalle: '1 l' },
  { slug: 'cafe-molido', label: 'Café molido', cantidad: 0.25, detalle: '250 g' },
  { slug: 'galletas-maria', label: 'Galletas María', cantidad: 0.8, detalle: '800 g' },
];

const nombre = (key) => STORE_BY_KEY[key]?.name ?? key;

/**
 * { si, no, updated }: cada línea lleva la opción más barata de Carrefour (por
 * kilo, litro o unidad), la mejor de las demás y la diferencia en % (negativa si
 * gana Carrefour). «Compensa» = gana o queda a un 5 % como mucho.
 */
export async function comparaCarrefour(items = COMPRA_SEMANAL) {
  const lineas = [];
  let updated = '';
  for (const it of items) {
    const { product: p, updated: u } = await loadPrecio(it.slug);
    const suyo = p?.rows.find((r) => r.store === 'carrefour');
    const rival = p?.rows.find((r) => RIVALES.includes(r.store)); // rows va de barato a caro
    if (!suyo || !rival) continue;
    updated = u > updated ? u : updated;
    lineas.push({ ...it, unit: p.unit, suyo, rival, rivalNombre: nombre(rival.store), pct: suyo.ppu / rival.ppu - 1 });
  }
  lineas.sort((a, b) => a.pct - b.pct);
  return { si: lineas.filter((l) => l.pct <= MARGEN), no: lineas.filter((l) => l.pct > MARGEN), updated };
}
