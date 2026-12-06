import { useEffect, useMemo, useState } from 'react';
import { REFERENCE_CP, storesForPostalCode } from '../../data/comparadorZonas.js';
import StoreBrowser from './StoreBrowser.jsx';
import PostalModal, { readCp, saveCp, useCpChange } from './PostalModal.jsx';
import { LangProvider } from './i18n.jsx';

// Catálogo de un súper incrustado en su página /supermercados/{slug}/: quien
// llega desde Google buscando «catálogo Bonpreu» u «ofertas Mercadona» ve los
// productos nada más entrar, y el texto informativo queda debajo.
// Misma vista que /?super=…. Las categorías con página propia
// (/supermercados/<súper>/<categoría>/, ver lib/categoriasSeo.js) se abren en
// ella; el resto, y el filtro de ofertas, van en la URL (?cat=…&ofertas=1).
// En una página de categoría o subcategoría (`page`, ver
// components/categorias/CategoryPage.astro) se muestra la misma vista con ella
// elegida; el resto del lateral, y «Todos los productos», llevan a sus páginas.

function readRoute(page) {
  const q = new URLSearchParams(window.location.search);
  if (page) {
    // #sub-<id> de una subcategoría de esta página; si no, la categoría entera.
    const sub = window.location.hash.match(/^#sub-(.+)$/)?.[1];
    return { cat: sub && page.ids.includes(sub) ? sub : page.id, offers: q.get('ofertas') === '1' };
  }
  return { cat: q.get('cat'), offers: q.get('ofertas') === '1' };
}

function Catalog({ storeKey, heading, categoryPages, page, adBand }) {
  const [ready, setReady] = useState(false);
  const [cp, setCp] = useState(null);
  const [editingCp, setEditingCp] = useState(false);
  useCpChange(setCp);
  const [route, setRoute] = useState({ cat: page?.id ?? null, offers: false });
  // Lo que se filtra en esta página no lleva a otra: fuera de los enlaces del lateral.
  const navPages = useMemo(() => {
    if (!page || !categoryPages) return categoryPages;
    return Object.fromEntries(Object.entries(categoryPages).filter(([id]) => !page.ids.includes(id)));
  }, [categoryPages, page]);

  useEffect(() => {
    // Enlaces antiguos con ?cat=<id>: a la página de esa categoría si la tiene.
    const initial = readRoute(page);
    // Enlaces antiguos a #sub-<id> de la página de la categoría: a la de la subcategoría.
    const oldSub = page && window.location.hash.match(/^#sub-(.+)$/)?.[1];
    if (oldSub && categoryPages?.[oldSub]) {
      window.location.replace(categoryPages[oldSub]);
      return undefined;
    }
    if (!page && initial.cat && !initial.offers && categoryPages?.[initial.cat]) {
      window.location.replace(categoryPages[initial.cat]);
      return undefined;
    }
    setCp(readCp());
    setRoute(initial);
    setReady(true);
    const onPop = () => setRoute(readRoute(page));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Con un CP donde la cadena no opera se enseñan los precios de su zona de
  // referencia (igual que sin CP): aquí se ha venido a ver este súper.
  const inZone = !!cp && storesForPostalCode(cp).some((s) => s.key === storeKey);
  const storeCp = !ready ? null : inZone ? cp : REFERENCE_CP[storeKey];

  useEffect(() => {
    document.documentElement.classList.toggle('cmp-locked', editingCp);
    return () => document.documentElement.classList.remove('cmp-locked');
  }, [editingCp]);

  const onCategory = (cat, offers = route.offers) => {
    if (page) {
      // Otra categoría, o «Todos los productos»: a su página.
      if (!cat || !page.ids.includes(cat)) {
        window.location.href = cat ? categoryPages?.[cat] ?? `${page.catalog}?cat=${encodeURIComponent(cat)}` : page.catalog;
        return;
      }
      const hash = cat === page.id ? '' : `#sub-${cat}`;
      window.history.pushState(null, '', `${window.location.pathname}${offers ? '?ofertas=1' : ''}${hash}`);
      setRoute({ cat, offers });
      return;
    }
    // Categoría con página propia: se abre su página, sin ?cat= en la URL.
    if (cat && !offers && categoryPages?.[cat]) {
      window.location.href = categoryPages[cat];
      return;
    }
    const q = new URLSearchParams();
    if (cat) q.set('cat', cat);
    if (offers) q.set('ofertas', '1');
    const search = q.toString();
    window.history.pushState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
    setRoute({ cat, offers });
  };

  return (
    <div className="cmp cmp-embedded" id="catalogo">
      <StoreBrowser
        storeKey={storeKey}
        heading={heading}
        categoryId={route.cat}
        offersOnly={route.offers}
        cp={storeCp}
        referenceZone={!inZone}
        onBack={() => { window.location.href = '/'; }}
        onCategory={onCategory}
        onEditZone={() => setEditingCp(true)}
        categoryPages={navPages}
        initialItems={page?.items ?? null}
        initialTotal={page?.count ?? null}
        initialTitle={page?.name ?? null}
        hideTitle={!!page}
        adBand={adBand}
      />
      {editingCp && (
        <PostalModal
          initial={cp}
          canClose
          onSave={(value) => { saveCp(value); setCp(value); setEditingCp(false); }}
          onClose={() => setEditingCp(false)}
        />
      )}
    </div>
  );
}

export default function StoreCatalog({ storeKey, heading, lang = 'es', categoryPages = null, page = null, adBand = false }) {
  return <LangProvider lang={lang}><Catalog storeKey={storeKey} heading={heading} categoryPages={categoryPages} page={page} adBand={adBand} /></LangProvider>;
}
