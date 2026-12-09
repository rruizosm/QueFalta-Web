// Datos estructurados de los artículos de Noticias: la sección «Preguntas
// frecuentes» del .mdx (## Preguntas frecuentes → ### pregunta + respuesta) se
// convierte en FAQPage, con las cifras vivas (<Precio …/>) ya resueltas.
import { loadPrecio } from './preciosSeo.js';
import { STORE_BY_KEY } from '../data/comparadorZonas.js';
import { euro, fechaLarga } from './preciosFormato.js';
import { evolucion, formatos, porCadena } from './preciosAnalisis.js';
import { fmtNum, periodoLargo } from './macro.js';

const NACIONALES = ['mercadona', 'lidl', 'carrefour', 'dia', 'aldi', 'alcampo'];

/** Texto de una cifra de /precios/ (mismos campos que components/blog/Precio.astro). */
export async function precioTexto(slug, campo) {
  const { product: p, updated } = await loadPrecio(slug);
  if (!p) return '—';
  const tienda = (r) => STORE_BY_KEY[r.store]?.name ?? r.store;
  const emp = p.rows.filter((r) => r.ppu <= p.best.ppu + 0.0001).map(tienda);
  const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] ?? '');
  const v = {
    mejor: () => `${euro(p.best.ppu)}/${p.unit}`,
    tienda: () => lista(emp),
    producto: () => p.best.name,
    peor: () => `${euro(p.worst.ppu)}/${p.unit}`,
    tiendaPeor: () => tienda(p.worst),
    media: () => `${euro(p.average)}/${p.unit}`,
    // Huevos: la media por unidad pasada a docena, que es como se compran.
    mediaDocena: () => `${euro(p.average * 12)} la docena`,
    diferencia: () => `${p.spreadPct} %`,
    // «en Lidl, 0,22 €/ud; en Carrefour, 0,22 €/ud…» (solo las grandes cadenas con datos).
    cadenasNacionales: () => {
      const cs = porCadena(p).filter((c) => NACIONALES.includes(c.store))
        .sort((a, b) => NACIONALES.indexOf(a.store) - NACIONALES.indexOf(b.store));
      const partes = cs.map((c) => `en ${c.name}, ${euro(c.best.ppu)}/${p.unit} (${c.best.name})`);
      return partes.length ? partes.join('; ') : '—';
    },
    // «el de 24 ud, desde 0,22 €/ud»
    formatoMasBarato: () => {
      const f = formatos(p);
      return f ? `el de ${f.list[0].label}, desde ${euro(f.list[0].best.ppu)}/${p.unit}` : '—';
    },
    cadenas: () => String(p.rows.length),
    fecha: () => fechaLarga(updated),
  }[campo];
  if (campo === 'ipc') {
    // «un 7,1 % por encima del de hace un año (dato de octubre de 2026)»: va tras «el precio de X está».
    const e = await evolucion(slug);
    if (!e) return '—';
    const x = e.ultimo.v;
    return `un ${fmtNum(Math.abs(x), 1)} % ${x >= 0 ? 'por encima' : 'por debajo'} del de hace un año (dato de ${periodoLargo(e.ultimo.t)})`;
  }
  return v ? v() : '—';
}

/** FAQPage del artículo, o null si no tiene sección de preguntas. */
export async function faqJsonLd(body) {
  const i = body?.search(/^## Preguntas frecuentes\s*$/m) ?? -1;
  if (i < 0) return null;
  const resto = body.slice(i).replace(/^## Preguntas frecuentes\s*\n/, '');
  const m = [null, resto.split(/^## /m)[0]];
  const items = [];
  for (const bloque of m[1].split(/^### /m).slice(1)) {
    const [q, ...resto] = bloque.split('\n');
    let a = resto.join('\n').trim();
    for (const t of [...a.matchAll(/<Precio\s+slug="([^"]+)"\s+campo="([^"]+)"\s*\/>/g)]) {
      a = a.replace(t[0], await precioTexto(t[1], t[2]));
    }
    a = a.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|`/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (q.trim() && a) items.push({ '@type': 'Question', name: q.trim(), acceptedAnswer: { '@type': 'Answer', text: a } });
  }
  return items.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items } : null;
}
