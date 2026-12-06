import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { LangProvider } from '../comparador/i18n.jsx';
import { markGenerated } from '../../lib/fichas.js';
import { Icon, ProductCard, SkeletonCard, StoreLogo } from '../comparador/ui.jsx';
import { offersPagePath } from '../../lib/ofertas.js';
import { dropsPagePath, hasDrops } from '../../lib/bajadas.js';
import { withAds, withCardAds, useGridColumns, AdWide } from '../comparador/AdInFeed.jsx';
import { KIND_LABEL, KIND_ORDER, byDiscount, unpackOffer } from '../../lib/ofertas.js';
import { categoryNavTree } from '../../lib/categoriasNav.js';

// Ofertas de un súper en /ofertas/<slug>/ (sin bloque de mayores rebajas: retirado
// a petición del usuario): la misma vista y las mismas clases que el catálogo
// (cabecera azul, lateral y tarjetas; estilos en catalog.css, según DESIGN.md),
// filtrando por categoría y por tipo de oferta. El HTML inicial (lo que lee
// Google) sale de las props; el resto se carga de datos.json y se filtra aquí.

const PAGE = 48;

const COPY = {
  es: {
    top: 'Las mayores rebajas',
    topSub: 'Los productos con más descuento sobre su precio anterior.',
    categories: 'Categorías',
    kinds: 'Tipo de oferta',
    allOffers: 'Todas las ofertas',
    allKinds: 'Todos los tipos',
    filters: 'Filtros',
    close: 'Cerrar filtros',
    offers: (n) => `${n.toLocaleString('es-ES')} ${n === 1 ? 'oferta' : 'ofertas'}`,
    sort: 'Ordenar',
    sortDiscount: 'Mayor descuento',
    sortPrice: 'Precio',
    sortName: 'Nombre',
    more: 'Ver más ofertas',
    none: 'No hay ofertas con estos filtros',
    noneText: 'Prueba con otra categoría o con otro tipo de oferta.',
    reset: 'Quitar filtros',
    scrollLeft: 'Anteriores',
    scrollRight: 'Siguientes',
    catalogTitle: 'Catálogo',
    catalogSub: 'Todos los productos y precios',
    dropsTitle: 'Bajadas de precio',
    dropsSub: 'Lo que ha bajado esta semana',
    offersTitle: 'Ofertas',
    offersSub: 'Rebajas, 2ª unidad, 3x2 y lotes',
  },
  ca: {
    top: 'Les rebaixes més grans',
    topSub: 'Els productes amb més descompte sobre el preu anterior.',
    categories: 'Categories',
    kinds: "Tipus d'oferta",
    allOffers: 'Totes les ofertes',
    allKinds: 'Tots els tipus',
    filters: 'Filtres',
    close: 'Tancar els filtres',
    offers: (n) => `${n.toLocaleString('ca-ES')} ${n === 1 ? 'oferta' : 'ofertes'}`,
    sort: 'Ordenar',
    sortDiscount: 'Més descompte',
    sortPrice: 'Preu',
    sortName: 'Nom',
    more: "Veure més ofertes",
    none: 'No hi ha ofertes amb aquests filtres',
    noneText: "Prova amb una altra categoria o amb un altre tipus d'oferta.",
    reset: 'Treure els filtres',
    scrollLeft: 'Anteriors',
    scrollRight: 'Següents',
    catalogTitle: 'Catàleg',
    catalogSub: 'Tots els productes i preus',
    dropsTitle: 'Baixades de preu',
    dropsSub: 'El que ha baixat aquesta setmana',
    offersTitle: 'Ofertes',
    offersSub: 'Rebaixes, 2a unitat, 3x2 i lots',
  },
};

// Página de bajadas de precio (/supermercados/<slug>/bajadas/): mismos componentes, otros textos.
const DROP_COPY = {
  es: {
    top: 'Las mayores bajadas',
    topSub: 'Los productos que más han bajado de precio esta semana.',
    allOffers: 'Todas las bajadas',
    offers: (n) => `${n.toLocaleString('es-ES')} ${n === 1 ? 'producto' : 'productos'} más ${n === 1 ? 'barato' : 'baratos'}`,
    sortDiscount: 'Mayor bajada',
    more: 'Ver más bajadas',
    none: 'No hay bajadas en esta categoría',
    noneText: 'Prueba con otra categoría.',
  },
  ca: {
    top: 'Les baixades més grans',
    topSub: 'Els productes que més han baixat de preu aquesta setmana.',
    allOffers: 'Totes les baixades',
    offers: (n) => `${n.toLocaleString('ca-ES')} ${n === 1 ? 'producte més barat' : 'productes més barats'}`,
    sortDiscount: 'Baixada més gran',
    more: 'Veure més baixades',
    none: 'No hi ha baixades en aquesta categoria',
    noneText: 'Prova amb una altra categoria.',
  },
};

const SORTERS = {
  discount: byDiscount,
  price: (a, b) => a.price - b.price || a.name.localeCompare(b.name, 'es'),
  name: (a, b) => a.label.localeCompare(b.label, 'es'),
};

function readParams() {
  const q = new URLSearchParams(window.location.search);
  return {
    cat: q.get('cat'),
    kind: KIND_ORDER.includes(q.get('tipo')) ? q.get('tipo') : null,
    order: SORTERS[q.get('orden')] ? q.get('orden') : 'discount',
  };
}

const Chevron = ({ open }) => (
  <svg className={`cmp-side-chev${open ? ' is-open' : ''}`} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
);

/** Sección plegable del lateral. Plegada, enseña lo que está elegido. */
function FilterSection({ id, title, open, onToggle, selected, children }) {
  return (
    <nav className={`ofb-sec${open ? ' is-open' : ''}`} aria-label={title}>
      <button type="button" className="ofb-sec-head" aria-expanded={open} aria-controls={`ofb-sec-${id}`} onClick={onToggle}>
        <span className="ofb-nav-title">{title}</span>
        {!open && selected && <em className="ofb-sec-sel">{selected}</em>}
        <Chevron open={open} />
      </button>
      {open && <div id={`ofb-sec-${id}`}>{children}</div>}
    </nav>
  );
}

function CategoryBranch({ node, lang, selected, catCounts, onCat, nested = false }) {
  const [expanded, setExpanded] = useState(true);
  const childrenId = useId();
  const Item = node.href ? 'a' : 'button';
  const active = selected === node.id;
  const count = node.href ? node.count : (catCounts[node.id] ?? 0);
  return (
    <li>
      <div className="ofb-category-row">
        <Item href={node.href} type={node.href ? undefined : 'button'}
          className={`${nested ? 'ofb-category-child' : 'cmp-side-root'}${active ? ' is-on' : ''}${count ? '' : ' is-empty'}`}
          aria-current={active ? 'page' : undefined} onClick={node.href ? undefined : () => onCat(node.id)}>
          <span>{node.name[lang]}</span>
          <em className="ofb-count">{count}</em>
        </Item>
        {node.children.length > 0 && <button type="button" className="ofb-category-toggle"
          aria-expanded={expanded} aria-controls={childrenId}
          aria-label={`${lang === 'ca' ? (expanded ? 'Plegar' : 'Desplegar') : (expanded ? 'Contraer' : 'Expandir')} ${node.name[lang]}`}
          onClick={() => setExpanded((value) => !value)}><Chevron open={expanded} /></button>}
      </div>
      {node.children.length > 0 && <ul id={childrenId} className="cmp-side-sub" hidden={!expanded}>
        {node.children.map((child) => <CategoryBranch key={child.id} node={child} lang={lang} selected={selected} catCounts={catCounts} onCat={onCat} nested />)}
      </ul>}
    </li>
  );
}

function FilterNav({ allHref, categoryPage, allTotal, c, lang, categories, catCounts, kindCounts, cat, kind, onCat, onKind, open, onToggle }) {
  const catName = categories.find((g) => g.id === cat)?.name[lang];
  const All = allHref ? "a" : "button";
  return (
    <div className="ofb-nav">
      {kindCounts.all != null && Object.keys(kindCounts.base).length > 0 && <FilterSection id="kinds" title={c.kinds} open={open.kinds} onToggle={() => onToggle('kinds')} selected={kind && KIND_LABEL[lang][kind]}>
        <button type="button" className={`cmp-side-all${kind ? '' : ' is-on'}`} aria-current={kind ? undefined : 'true'} onClick={() => onKind(null)}>
          <span>{c.allKinds}</span>
          <em className="ofb-count">{kindCounts.all}</em>
        </button>
        <ul className="cmp-side-list">
          {KIND_ORDER.filter((k) => kindCounts.base[k]).map((k) => (
            <li key={k}>
              <button
                type="button"
                className={`cmp-side-root${kind === k ? ' is-on' : ''}${kindCounts[k] ? '' : ' is-empty'}`}
                aria-current={kind === k ? 'true' : undefined}
                onClick={() => onKind(k)}
              >
                <span>{KIND_LABEL[lang][k]}</span>
                <em className="ofb-count">{kindCounts[k] ?? 0}</em>
              </button>
            </li>
          ))}
        </ul>
      </FilterSection>}
      <FilterSection id="cats" title={c.categories} open={open.cats} onToggle={() => onToggle('cats')} selected={catName}>
        <All href={allHref} type={allHref ? undefined : "button"} className={`cmp-side-all${(cat || categoryPage) ? '' : ' is-on'}`} aria-current={(cat || categoryPage) ? undefined : 'page'} onClick={allHref ? undefined : () => onCat(null)}>
          <span>{c.allOffers}</span>
          <em className="ofb-count">{allTotal ?? catCounts.all}</em>
        </All>
        <ul className="cmp-side-list">
          {categoryNavTree(categories).map((node) => <CategoryBranch key={node.id} node={node} lang={lang} selected={categoryPage ?? cat} catCounts={catCounts} onCat={onCat} />)}
        </ul>
      </FilterSection>
    </div>
  );
}

const LINK_ICONS = {
  catalog: <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></>,
  drops: <><path d="M3 7l6 6 4-4 8 8" /><path d="M21 11v6h-6" /></>,
  offers: <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" /><circle cx="7.5" cy="7.5" r="1.5" /></>,
};

/** Bloques sobre los filtros (en tableta, en la cabecera), como en el catálogo:
 *  al catálogo y a la otra página de la cadena (bajadas u ofertas). */
function StoreLinks({ links }) {
  return links.map((l) => (
    <a key={l.id} className="cmp-drops" href={l.href}>
      <span className="cmp-drops-arrow" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">{LINK_ICONS[l.id]}</svg>
      </span>
      <span className="cmp-drops-copy">
        <span className="cmp-drops-title">{l.title}</span>
        <span className="cmp-drops-sub">{l.sub}</span>
      </span>
      <Icon.arrow width="16" height="16" className="cmp-drops-go" />
    </a>
  ));
}

function TopRow({ c, items }) {
  const ref = useRef(null);
  const scroll = (dir) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };
  if (!items.length) return null;
  return (
    <section className="ofb-top">
      <div className="ofb-top-head">
        <div>
          <h2>{c.top}</h2>
          <p>{c.topSub}</p>
        </div>
        <div className="ofb-top-arrows">
          <button type="button" onClick={() => scroll(-1)} aria-label={c.scrollLeft}><Icon.arrow width="18" height="18" style={{ rotate: '180deg' }} /></button>
          <button type="button" onClick={() => scroll(1)} aria-label={c.scrollRight}><Icon.arrow width="18" height="18" /></button>
        </div>
      </div>
      <div className="ofb-top-row" ref={ref}>
        {withCardAds(items.map((p, i) => <ProductCard key={p.uid} index={i} product={p} isBest={false} />), 2)}
      </div>
    </section>
  );
}

function Browser({ lang, store, categories, kinds, top, initial, total, dataUrl, scopedRows, categoryPage, categoryTitle, allHref, allTotal, mode = 'ofertas', heading, lead, catalogHref, catalogLabel }) {
  const [gridCols, gridRef] = useGridColumns();
  const base = COPY[lang] ?? COPY.es;
  const c = mode === 'bajadas' ? { ...base, ...(DROP_COPY[lang] ?? DROP_COPY.es) } : base;
  const [rows, setRows] = useState(scopedRows ?? null);
  const [failed, setFailed] = useState(false);
  const [cat, setCat] = useState(null);
  const [kind, setKind] = useState(null);
  const [order, setOrder] = useState('discount');
  const [visible, setVisible] = useState(scopedRows ? scopedRows.length : PAGE);
  const [drawer, setDrawer] = useState(false);
  // Secciones del lateral abiertas (compartido por el lateral y el cajón móvil).
  const [open, setOpen] = useState({ kinds: true, cats: true });
  const toggleSection = (key) => setOpen((o) => ({ ...o, [key]: !o[key] }));
  const mainRef = useRef(null);

  useEffect(() => {
    const p = readParams();
    if (allHref && p.cat) {
      const target = categories.find((g) => (g.legacyId ?? g.id) === p.cat)?.href;
      if (target) { window.location.replace(target); return; }
    }
    setCat(allHref ? null : p.cat);
    setKind(p.kind);
    setOrder(p.order);
    // Compilada se sirve tal cual; `astro dev` (trailingSlash: always) la quiere con barra.
    const get = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
    if (scopedRows) return;
    get(dataUrl)
      .catch(() => get(`${dataUrl}/`))
      .then((d) => setRows(d.rows))
      .catch(() => setFailed(true));
  }, [dataUrl]);

  // Filtros en la URL (sin crear historial).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const set = (k, v) => (v ? q.set(k, v) : q.delete(k));
    set('cat', cat);
    set('tipo', kind);
    set('orden', order === 'discount' ? null : order);
    const search = q.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
  }, [cat, kind, order]);

  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setDrawer(false); };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('cmp-locked');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('cmp-locked');
    };
  }, [drawer]);

  const all = useMemo(() => (rows ?? initial).map((r) => unpackOffer(r, store, lang)), [rows, initial, store, lang]);
  const filtering = !!(cat || kind || order !== 'discount');
  const waiting = !rows && filtering && !failed;

  const filtered = useMemo(() => all
    .filter((p) => (!cat || p.category === cat) && (!kind || p.kind === kind))
    .sort(SORTERS[order]), [all, cat, kind, order]);
  const listed = filtered;

  // Recuentos cruzados: categorías según el tipo elegido y al revés.
  const catCounts = useMemo(() => {
    if (!rows) return { all: total, ...Object.fromEntries(categories.map((g) => [g.id, g.count])) };
    const m = { all: 0 };
    for (const p of all) if (!kind || p.kind === kind) { m.all += 1; m[p.category] = (m[p.category] ?? 0) + 1; }
    return m;
  }, [rows, all, kind, categories, total]);
  const kindCounts = useMemo(() => {
    const base = Object.fromEntries(kinds.map((k) => [k.k, k.count]));
    if (!rows) return { all: total, base, ...base };
    const m = { all: 0, base };
    for (const p of all) if (!cat || p.category === cat) { m.all += 1; m[p.kind] = (m[p.kind] ?? 0) + 1; }
    return m;
  }, [rows, all, cat, kinds, total]);

  const choose = (setter) => (value) => {
    setter(value);
    setVisible(PAGE);
    setDrawer(false);
    const top = mainRef.current?.getBoundingClientRect().top;
    if (top != null && top < 0) mainRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const onCat = choose(setCat);
  const onKind = choose(setKind);

  const catName = categories.find((g) => g.id === cat)?.name[lang];
  const title = categoryTitle ?? catName ?? c.allOffers;
  const count = rows ? filtered.length : (filtering ? null : total);
  const shown = listed.slice(0, visible);
  const hasMore = rows ? listed.length > visible : total > shown.length;

  const nav = (
    <FilterNav allHref={allHref} allTotal={allTotal} categoryPage={categoryPage} c={c} lang={lang} categories={categories} catCounts={catCounts} kindCounts={kindCounts} cat={cat} kind={kind} onCat={onCat} onKind={onKind} open={open} onToggle={toggleSection} />
  );

  const other = mode === 'bajadas'
    ? { id: 'offers', href: offersPagePath(store, lang), title: c.offersTitle, sub: c.offersSub }
    : { id: 'drops', href: hasDrops(store) ? dropsPagePath(store, lang) : null, title: c.dropsTitle, sub: c.dropsSub };
  const links = [{ id: 'catalog', href: catalogHref, title: c.catalogTitle, sub: c.catalogSub }, other].filter((l) => l.href);
  const chosen = [categoryTitle ?? catName, kind && KIND_LABEL[lang][kind]].filter(Boolean).join(' · ');

  return (
    <div className="cmp cmp-embedded ofb">
      <div className="cmp-store">
      <header className="cmp-store-head">
        <div className="cmp-store-head-inner">
          <div className="cmp-store-title">
            <StoreLogo store={store} size={64} />
            <div>
              <h1>{heading}</h1>
              <p dangerouslySetInnerHTML={{ __html: lead }} />
              <p><a className="ofb-head-link" href={catalogHref}>{catalogLabel} →</a></p>
            </div>
          </div>
          <div className="cmp-store-head-promos"><StoreLinks links={links} /></div>
        </div>
      </header>

      {/* Franja de anuncio de la página, debajo de la cabecera. */}
      <div className="cmp-ad-band"><AdWide className="cmp-ad-wide" always compactMobile /></div>

      <div className="cmp-store-layout">
        <aside className="cmp-side">
          <StoreLinks links={links} />
          {nav}
        </aside>

        <section className="cmp-store-main" ref={mainRef}>
          <div className="cmp-results-head">
            <div>
              {kind && <span className="cmp-eyebrow">{KIND_LABEL[lang][kind]}</span>}
              <h2 aria-live="polite">{title}</h2>
              {count != null && <p className="cmp-store-count">{c.offers(count)}</p>}
            </div>
            <div className="cmp-store-tools">
              {/* Filtros (sin lateral, ≤820 px): solo el icono, junto a «Ordenar». */}
              <button
                type="button"
                className={`cmp-side-open${chosen ? ' is-filtered' : ''}`}
                onClick={() => setDrawer(true)}
                aria-label={`${c.filters}: ${chosen || c.allOffers}`}
                title={c.filters}
              >
                <Icon.list width="18" height="18" />
              </button>
              <label className="cmp-sort">
                <span>{c.sort}</span>
                <select value={order} onChange={(e) => choose(setOrder)(e.target.value)}>
                  <option value="discount">{c.sortDiscount}</option>
                  <option value="price">{c.sortPrice}</option>
                  <option value="name">{c.sortName}</option>
                </select>
              </label>
            </div>
          </div>

          {waiting ? (
            <div className="cmp-grid-cards">{Array.from({ length: 9 }, (_, i) => <SkeletonCard key={i} />)}</div>
          ) : shown.length === 0 ? (
            <div className="cmp-empty">
              <span className="cmp-empty-icon"><Icon.search width="28" height="28" /></span>
              <h3>{c.none}</h3>
              <p>{c.noneText}</p>
              <div className="cmp-popular cmp-popular-center">
                <button type="button" className="cmp-chip" onClick={() => { onCat(null); setKind(null); }}>{c.reset}</button>
              </div>
            </div>
          ) : (
            <>
              <div className="cmp-grid-cards" ref={gridRef}>
                {withAds(shown.map((p, i) => <ProductCard key={p.uid} index={i % PAGE} product={p} isBest={false} />), gridCols)}
              </div>
              {hasMore && (
                <div className="cmp-more">
                  <button type="button" className="cmp-chip" disabled={!rows} onClick={() => setVisible((v) => v + PAGE)}>
                    {c.more}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {drawer && (
        <div className="cmp-drawer-root">
          <div className="cmp-sheet-backdrop" onClick={() => setDrawer(false)} />
          <aside className="cmp-drawer" role="dialog" aria-modal="true" aria-label={c.filters}>
            <div className="cmp-drawer-head">
              <strong>{c.filters}</strong>
              <button type="button" className="cmp-sheet-x" onClick={() => setDrawer(false)} aria-label={c.close}>
                <Icon.close width="18" height="18" />
              </button>
            </div>
            <div className="cmp-drawer-scroll">{nav}</div>
          </aside>
        </div>
      )}
      </div>
    </div>
  );
}

export default function OffersBrowser(props) {
  // Antes de pintar: las fichas generadas de lo que trae el HTML (ver lib/fichas.js).
  markGenerated(props.generated);
  return <LangProvider lang={props.lang}><Browser {...props} /></LangProvider>;
}
