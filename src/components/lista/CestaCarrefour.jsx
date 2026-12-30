import { AVISO_CARREFOUR, awinLink } from '../../data/afiliados.js';
import { carrefourEnCesta } from '../../lib/ctaCarrefour.js';
import { listaLabel, listaStores } from '../../lib/listaCadenas.js';
import { operates } from './listaPrecios.js';

// «Comprar esta lista en Carrefour» (enlace de afiliado): en el panel de la lista
// y en /comparar-cesta/. Sale siempre que haya productos, Carrefour opere en el
// código postal y haya enlace en AWIN_LINKS['lista-cesta']. Si se puede comparar, dice
// si Carrefour es lo más barato o cuánto cuesta de más (ctaCarrefour.js).

const TEXTS = {
  es: {
    label: 'Publicidad: comprar en Carrefour', tag: 'Publicidad · Enlace de afiliado', cta: 'Comprar esta lista en Carrefour',
    best: 'Carrefour es lo más barato para tu lista',
    near: (x, s) => `En Carrefour, tu lista sale por ${x} más que en ${s}, la opción más barata`,
    of: (a, b) => ` (tiene ${a} de ${b} productos)`,
    how: 'Se abre la web de Carrefour. Los productos no se añaden solos al carro: ten la lista a mano.',
  },
  ca: {
    label: 'Publicitat: comprar a Carrefour', tag: "Publicitat · Enllaç d'afiliat", cta: 'Comprar aquesta llista a Carrefour',
    best: 'Carrefour és el més barat per a la teva llista',
    near: (x, s) => `A Carrefour, la teva llista surt per ${x} més que a ${s}, l'opció més barata`,
    of: (a, b) => ` (té ${a} de ${b} productes)`,
    how: "S'obre el web de Carrefour. Els productes no s'afegeixen sols al carro: tingues la llista a mà.",
  },
};

const euro = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export default function CestaCarrefour({ rows, cp, lang = 'es' }) {
  const href = awinLink('lista-cesta');
  if (!href || !rows.length || !operates('carrefour', cp)) return null;
  const r = carrefourEnCesta(rows, listaStores(cp).map((s) => s.key));
  const t = TEXTS[lang] ?? TEXTS.es;
  return (
    <aside className="ql-carrefour" aria-label={t.label} data-track-loc="lista-cesta">
      <p className="ql-carrefour-tag">{t.tag}</p>
      {r && (
        <p className="ql-carrefour-txt">
          {r.gana ? t.best : t.near(euro.format(r.extra), listaLabel(r.rival))}{r.found < r.total && t.of(r.found, r.total)}.
        </p>
      )}
      <a className="ql-carrefour-btn" href={href} target="_blank" rel="sponsored nofollow noopener" data-merchant="carrefour" data-item="lista-cesta">
        {t.cta} <span aria-hidden="true">↗</span>
      </a>
      <p className="ql-carrefour-note">{t.how} {AVISO_CARREFOUR[lang] ?? AVISO_CARREFOUR.es}</p>
    </aside>
  );
}
