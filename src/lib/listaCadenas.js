import { STORE_BY_KEY } from '../data/comparadorZonas.js';

// Cadenas del bloque «Tu compra en otros supermercados»: las cuatro de toda
// España y, según la provincia del código postal, la más implantada de las demás.
// No salen todas las de la zona (en Cataluña son 15): cada una son varias
// consultas por producto.
const NATIONAL = ['mercadona', 'carrefour', 'dia', 'lidl'];
// Provincia → cadena local. Es la que más tiendas tiene allí según la tabla
// `stores` (27-12-2026). Excepción: en Barcelona, Girona y Tarragona, Esclat.
const LOCAL_BY_PROVINCE = Object.fromEntries(Object.entries({
  esclat: '08 17 43',
  plusfresc: '25',
  consum: '02 03 04 12 13 16 18 23 30 46',
  eljamon: '11 14 21 41',
  ahorramas: '19 28 45',
  eroski: '01 07 15 20 24 26 31 32 40 48',
  bm: '39',
  gadis: '27 47',
  froiz: '36 49',
  bonarea: '22 44',
  hiperdino: '35 38',
  alcampo: '05 09 33 34 37 42 50',
  aldi: '06 10 29 52',
}).flatMap(([store, provinces]) => provinces.split(' ').map((p) => [p, store])));
// Dia no tiene tiendas en Canarias; allí entra Aldi en su lugar.
const CANARY = ['mercadona', 'carrefour', 'lidl', 'aldi'];
// Sin código postal no se sabe la zona.
const DEFAULT_STORES = [...NATIONAL, 'esclat'];

const LABELS = { esclat: 'Esclat' };
export const listaLabel = (key) => LABELS[key] ?? STORE_BY_KEY[key]?.name ?? key;

/** Cadenas con las que se compara la lista en un código postal, en orden: [{ key, label }]. */
export function listaStores(cp) {
  let keys = DEFAULT_STORES;
  if (cp) {
    const province = cp.slice(0, 2);
    const local = LOCAL_BY_PROVINCE[province];
    keys = [...(province === '35' || province === '38' ? CANARY : NATIONAL), ...(local ? [local] : [])];
  }
  return keys.map((key) => ({ key, label: listaLabel(key) }));
}
