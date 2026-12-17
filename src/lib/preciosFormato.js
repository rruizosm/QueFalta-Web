// Formatos compartidos por la home y las páginas /precios/.

const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export const euro = (n) => eur.format(n);
export const UNIT_NAME = { l: 'litro', kg: 'kilo', ud: 'unidad' };

const parse = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** "4 de noviembre de 2026" */
export const fechaLarga = (iso) => parse(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

/** "noviembre 2026" */
export const mesAnio = (iso) => parse(iso).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(' de ', ' ');

/**
 * Nombre del producto dentro de una frase («precio de roscón de Reyes»): en
 * minúscula salvo los nombres propios. Si la primera palabra es una marca
 * («Coca-Cola») se deja tal cual; si hay un nombre propio después («Galletas
 * María», «Roscón de Reyes»), solo baja la inicial.
 */
export function enFrase(name) {
  const [first] = name.split(' ');
  if (/[A-Z]/.test(first.slice(1))) return name;
  return /[A-Z]/.test(name.slice(1)) ? name.charAt(0).toLowerCase() + name.slice(1) : name.toLowerCase();
}
