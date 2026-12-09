import { useEffect, useMemo, useRef, useState } from 'react';
import { REFERENCE_CP, STORES, STORE_BY_KEY, storesForPostalCode } from '../../data/comparadorZonas.js';
import { apiConfigured, norm, searchAllStores } from '../../lib/comparadorApi.js';
import { storeIntent } from '../../lib/storeIntent.js';
import { catalogPath, searchPath } from '../../lib/rutas.js';
import { offersPagePath } from '../../lib/ofertas.js';
import { Icon, ProductCard, SkeletonCard } from './ui.jsx';
import StoreBrowser from './StoreBrowser.jsx';
import KitchenPicks from './KitchenPicks.jsx';
import { withAds, useGridColumns, AdWide } from './AdInFeed.jsx';
import PostalModal, { readCp, saveCp, useCpChange } from './PostalModal.jsx';
import { LangProvider, useT } from './i18n.jsx';
import { track } from '../../lib/track.js';

// Comparador de precios entre supermercados (isla React de / y /ca/comparador/).
// Busca en los catálogos reales de Supabase (comparadorApi.js) solo en los
// súper del código postal del usuario. La portada se ve sin CP (un aviso que
// tape la página perjudica en Google): se pide al buscar en todos los súper, y
// se recuerda en este navegador (`qf-cp`). Un súper se abre sin CP con los
// precios de su zona de referencia (REFERENCE_CP): quien llega buscando «ofertas
// Bonpreu» quiere ver productos, no un formulario.

// Cada súper tiene su página de catálogo (catalogPath): /supermercados/<slug>/ y,
// en catalán, /ca/supermercats/<slug>/. La portada enlaza ahí y las direcciones
// antiguas /?super=… (y /ca/comparador/?super=…) saltan a ella.
// La búsqueda tiene su propia página (mode="search": /buscar/?q=… y
// /ca/cercar/?q=…, ver searchPath). Desde la portada, buscar salta allí, y los
// enlaces antiguos /?q=… también. En esa página la búsqueda vive en la URL:
// atrás del navegador (también al volver de una ficha de producto) y los
// enlaces compartidos funcionan.
function readRoute() {
  const q = new URLSearchParams(window.location.search);
  return { store: q.get('super'), cat: q.get('cat'), offers: q.get('ofertas') === '1', q: q.get('q') };
}

/* ───────────────────────────── Página ───────────────────────────── */

const PAGE = 24;

function ComparadorPage({ mode }) {
  const isSearchPage = mode === 'search';
  const t = useT();
  const [gridCols, gridRef] = useGridColumns();
  const [ready, setReady] = useState(false);
  const [cp, setCp] = useState(null);
  const [editingCp, setEditingCp] = useState(false);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [searchId, setSearchId] = useState(0);
  const [focused, setFocused] = useState(false);
  // Por defecto, del envase más barato al más caro (decisión del usuario 2026-11-25).
  const [sort, setSort] = useState('price');
  const [storeFilter, setStoreFilter] = useState(null); // null = todos los de la zona
  const [byStore, setByStore] = useState({}); // súper → productos
  const [pending, setPending] = useState([]); // súper que aún no han respondido
  const [failed, setFailed] = useState([]);
  const [visible, setVisible] = useState(PAGE);
  const [scrollTick, setScrollTick] = useState(0);
  const [route, setRoute] = useState({ store: null, cat: null, offers: false });
  const searchRef = useRef(null);
  const compareRef = useRef(null);
  const resultsRef = useRef(null);
  useCpChange((value) => { setCp(value); setStoreFilter(null); });

  useEffect(() => {
    // Enlace antiguo a un súper en la portada → su página de catálogo.
    const old = readRoute();
    if (old.store && STORE_BY_KEY[old.store]) {
      window.location.replace(catalogPath(old.store, t.lang, { cat: old.cat, offers: old.offers }));
      return undefined;
    }
    const initial = new URLSearchParams(window.location.search).get('q');
    // Enlace antiguo a una búsqueda en la portada (/?q=…) → página de búsqueda.
    if (!isSearchPage && initial?.trim().length >= 2) {
      window.location.replace(searchPath(initial, t.lang));
      return undefined;
    }
    setCp(readCp());
    setRoute(readRoute());
    setReady(true);
    if (initial?.trim().length >= 2) {
      setQuery(initial);
      setSubmitted(initial.trim());
    }
    const onPop = () => {
      const next = readRoute();
      setRoute(next);
      const q = next.q?.trim() ?? '';
      if (!next.store) {
        setQuery(next.q ?? '');
        setSubmitted(q.length >= 2 ? q : '');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (store, cat = null, offers = false) => {
    if (store) {
      window.location.assign(catalogPath(store, t.lang, { cat, offers }));
      return;
    }
    const q = new URLSearchParams();
    if (store) q.set('super', store);
    if (cat) q.set('cat', cat);
    if (store && offers) q.set('ofertas', '1');
    const search = q.toString();
    window.history.pushState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
    setRoute({ store, cat, offers });
  };

  // Sin CP no se puede buscar en todos los súper de la zona: se pide aquí.
  const needsCp = ready && !cp && !!submitted;
  const showModal = ready && (editingCp || needsCp);
  const zoneStores = useMemo(() => (cp ? storesForPostalCode(cp) : []), [cp]);
  const zoneKeys = useMemo(() => new Set(zoneStores.map((s) => s.key)), [zoneStores]);
  const activeKeys = storeFilter ?? zoneKeys;
  // Un súper de la URL que no opera en esta zona no se abre. Sin CP se abre
  // cualquiera, con los precios de su CP de referencia.
  const storeKey = !route.store || !STORE_BY_KEY[route.store] ? null
    : !cp || zoneKeys.has(route.store) ? route.store : null;
  const storeCp = cp ?? (storeKey ? REFERENCE_CP[storeKey] : null);
  const outOfZone = cp && route.store && !storeKey ? STORE_BY_KEY[route.store]?.name : null;

  // Bloquea el scroll del fondo con el modal abierto.
  useEffect(() => {
    document.documentElement.classList.toggle('cmp-locked', showModal);
    return () => document.documentElement.classList.remove('cmp-locked');
  }, [showModal]);

  // Búsqueda real: un RPC por súper de la zona, pintando según responden.
  useEffect(() => {
    const q = submitted.trim();
    if (!q || !cp || !apiConfigured) return undefined;
    const ctrl = new AbortController();
    const stores = zoneStores.map((s) => s.key);
    setByStore({});
    setFailed([]);
    setPending(stores);
    setVisible(PAGE);
    // GA4 `search`: una vez por búsqueda, cuando han respondido todos los súper.
    const tally = { left: stores.length, results: 0, withResults: 0, failed: 0 };
    searchAllStores({
      query: q, cp, stores, limit: 12, signal: ctrl.signal, lang: t.lang,
      onStore: (store, products) => {
        if (products) setByStore((prev) => ({ ...prev, [store]: products }));
        else setFailed((prev) => [...prev, store]);
        setPending((prev) => prev.filter((s) => s !== store));
        if (ctrl.signal.aborted) return;
        if (products) { tally.results += products.length; if (products.length) tally.withResults += 1; } else tally.failed += 1;
        if (--tally.left === 0) {
          track('search', {
            search_term: q.slice(0, 100),
            search_scope: 'all',
            results_count: tally.results,
            stores_with_results: tally.withResults,
            stores_count: stores.length,
            stores_failed: tally.failed,
          });
        }
      },
    });
    return () => ctrl.abort();
  }, [submitted, searchId, cp, zoneStores, t.lang]);

  const suggestions = useMemo(() => {
    const q = norm(query.trim());
    if (q.length < 2) return [];
    return t.suggestions.filter((l) => norm(l).includes(q) && norm(l) !== q).slice(0, 6);
  }, [query, t]);
  // Si lo escrito es una cadena («bonpreu», «ofertas mercadona»), la primera
  // sugerencia abre su catálogo.
  const intent = useMemo(() => (query.trim().length >= 2 ? storeIntent(query) : null), [query]);

  const results = useMemo(() => {
    const list = Object.entries(byStore)
      .filter(([store]) => activeKeys.has(store))
      .flatMap(([, products]) => products);
    const byPpu = (a, b) => (a.ppu ?? Infinity) - (b.ppu ?? Infinity) || a.price - b.price;
    const sorters = {
      // Relevancia: intercala súper por su posición en el ranking (1º de cada uno, 2º…).
      relevance: (a, b) => a.rank - b.rank || byPpu(a, b),
      ppu: byPpu,
      price: (a, b) => a.price - b.price,
      store: (a, b) => STORE_BY_KEY[a.store].name.localeCompare(STORE_BY_KEY[b.store].name) || a.rank - b.rank,
    };
    return list.sort(sorters[sort]);
  }, [byStore, activeKeys, sort]);

  // Mejor precio por unidad de medida entre los resultados (kg, l y ud por separado).
  const bestPpu = useMemo(() => {
    const m = {};
    for (const p of results) if (p.ppu != null && (m[p.unit] == null || p.ppu < m[p.unit])) m[p.unit] = p.ppu;
    return m;
  }, [results]);

  // El texto para buscadores (fuera de la isla) solo acompaña a la portada.
  const showingHome = !isSearchPage && !storeKey && !submitted;
  useEffect(() => {
    document.documentElement.classList.toggle('cmp-in-view', !showingHome);
  }, [showingHome]);

  const loading = pending.length > 0;
  const answered = zoneStores.length - pending.length;
  const openStore = ({ store, offers }) => {
    setFocused(false);
    searchRef.current?.blur();
    setQuery('');
    setSubmitted('');
    // «ofertas mercadona» → su página de ofertas, si la tiene.
    const offersPage = offers ? offersPagePath(store, t.lang) : null;
    if (offersPage) { window.location.assign(offersPage); return; }
    navigate(store, null, offers);
    window.scrollTo({ top: 0 });
  };

  const runSearch = (text) => {
    const clean = text.trim();
    if (clean.length < 2) return;
    // Buscar el nombre de un súper lleva a su catálogo, no a productos que lo mencionen.
    const wanted = storeIntent(clean);
    if (wanted) { openStore(wanted); return; }
    // Desde la portada, los resultados se ven en su propia página.
    if (!isSearchPage) {
      setFocused(false);
      window.location.assign(searchPath(clean, t.lang));
      return;
    }
    setQuery(text);
    setSubmitted(clean);
    setSearchId((n) => n + 1);
    setStoreFilter(null);
    setFocused(false);
    searchRef.current?.blur();
    // En la URL, para volver a estos resultados desde una ficha.
    const url = `${window.location.pathname}?q=${encodeURIComponent(clean)}`;
    if (new URLSearchParams(window.location.search).get('q') !== clean) window.history.pushState(null, '', url);
    if (cp) setScrollTick((n) => n + 1);
  };

  // «Comparar» es un ENLACE de verdad a /buscar/?q=… (no un botón que pinta en
  // la misma página): los anuncios de viñeta de AdSense solo salen al pulsar un
  // enlace a otra página del sitio, y es Google quien decide si sale y cuándo.
  // Enter en la caja hace click en este enlace.
  const compareHref = query.trim().length >= 2 ? searchPath(query, t.lang) : undefined;
  const onCompareClick = (e) => {
    const clean = query.trim();
    if (clean.length < 2) { e.preventDefault(); return; }
    const wanted = storeIntent(clean);
    track('compare_click', { search_term: clean.slice(0, 100), from: isSearchPage ? 'search' : 'home', opens_store: wanted?.store ?? '' });
    if (wanted) { e.preventDefault(); openStore(wanted); return; }
    setFocused(false);
  };

  // Tras pintar los resultados, baja hasta ellos (no antes: el alto cambia).
  useEffect(() => {
    if (scrollTick) resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [scrollTick]);

  const toggleStore = (key) => {
    const next = new Set(storeFilter ?? []);
    if (next.has(key)) next.delete(key); else next.add(key);
    setStoreFilter(next.size === 0 ? null : next);
    setVisible(PAGE);
  };

  const saveZone = (value) => {
    saveCp(value);
    setCp(value);
    setStoreFilter(null);
    setEditingCp(false);
    if (submitted) setScrollTick((n) => n + 1);
    else setTimeout(() => searchRef.current?.focus(), 60);
  };

  // Cerrar sin CP cancela la búsqueda que lo pedía; la vista de súper sigue
  // abierta (funciona con el CP de referencia).
  const closeZone = () => {
    setEditingCp(false);
    if (cp || route.store) return;
    setSubmitted('');
    setRoute({ store: null, cat: null, offers: false });
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
  };

  const searchForm = (
    <form className={`cmp-search${focused ? ' is-focused' : ''}`} role="search" onSubmit={(e) => { e.preventDefault(); compareRef.current?.click(); }}>
      <Icon.search width="22" height="22" className="cmp-search-icon" />
      <input
        ref={searchRef}
        type="search"
        value={query}
        placeholder={t.searchPlaceholder}
        aria-label={t.searchLabel}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={80}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 120)}
      />
      {compareHref ? (
        <a
          ref={compareRef}
          href={compareHref}
          className="cmp-btn cmp-btn-primary cmp-search-btn"
          onClick={onCompareClick}
        >
          <span>{t.compare}</span>
          <Icon.arrow width="18" height="18" />
        </a>
      ) : (
        <button
          ref={compareRef}
          type="button"
          className="cmp-btn cmp-btn-primary cmp-search-btn"
          aria-disabled="true"
          onClick={onCompareClick}
        >
          <span>{t.compare}</span>
          <Icon.arrow width="18" height="18" />
        </button>
      )}
      {focused && (intent || suggestions.length > 0) && (
        <ul className="cmp-suggest" role="listbox">
          {intent && (
            <li>
              <button type="button" role="option" aria-selected="true" className="cmp-suggest-store" onMouseDown={(e) => e.preventDefault()} onClick={() => openStore(intent)}>
                <img src={STORE_BY_KEY[intent.store].logo} alt="" width="22" height="22" />
                {intent.offers ? t.goOffers(STORE_BY_KEY[intent.store].name) : t.goCatalog(STORE_BY_KEY[intent.store].name)}
                <Icon.arrow width="15" height="15" className="cmp-suggest-go" />
              </button>
            </li>
          )}
          {suggestions.map((s) => (
            <li key={s}>
              <button type="button" role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => runSearch(s)}>
                <Icon.search width="15" height="15" />
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );

  return (
    <div className={`cmp${isSearchPage ? ' cmp-find' : ''}`}>
      {storeKey ? (
        <StoreBrowser
          key={storeKey}
          storeKey={storeKey}
          categoryId={route.cat}
          offersOnly={route.offers}
          cp={storeCp}
          referenceZone={!cp}
          onBack={() => { navigate(null); window.scrollTo({ top: 0 }); }}
          onCategory={(cat, offers = route.offers) => navigate(storeKey, cat, offers)}
          onEditZone={() => setEditingCp(true)}
        />
      ) : (
      <>
      {/* ───────── Hero + buscador (solo portada) ───────── */}
      {!isSearchPage && (
      <section className="cmp-hero">
        <div className="cmp-hero-bg" aria-hidden="true">
          <span className="cmp-orb cmp-orb-1" />
          <span className="cmp-orb cmp-orb-2" />
          <span className="cmp-grid" />
        </div>
        <div className="cmp-hero-inner">
          <h1 className="cmp-kicker">{t.kicker}</h1>
          <p className="cmp-title">
            {t.titleA}<br />
            <span>{t.titleB}</span>{t.titleC}
          </p>
          <p className="cmp-lead">{t.lead}</p>

          {searchForm}

          <div className="cmp-popular">
            <span>{t.popular}</span>
            {t.popularItems.map((p) => (
              <button type="button" key={p} className="cmp-chip" onClick={() => runSearch(p)}>{p}</button>
            ))}
          </div>

          <div className="qh-picker">
            <h2 className="qh-picker-title">{t.picker}</h2>
            {outOfZone && <p className="qh-picker-note" role="status">{t.notInZone(outOfZone)}</p>}
            <div className="qh-cats">
              {(cp ? zoneStores : STORES).map((s) => (
                // Enlace de verdad (lo siguen los buscadores) a la página del catálogo.
                <a key={s.key} className="qh-cat" href={catalogPath(s.key, t.lang)}>
                  <span className="qh-cat-emoji"><img src={s.logo} alt="" width="36" height="36" /></span>
                  <span className="qh-cat-label">{s.name}</span>
                  <span className="qh-arrow" aria-hidden="true"><Icon.arrow width="13" height="13" /></span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* ───────── Resultados o portada ───────── */}
      <div ref={resultsRef} className="cmp-body">
        {/* Página de búsqueda: franja de anuncio (la misma unidad que la cabecera
            del catálogo de cada súper) y, debajo, el buscador. */}
        {isSearchPage && <AdWide className="cmp-ad-wide cmp-ad-search" always />}
        {isSearchPage && (
          <div className="cmp-find-bar">
            {/* El H1 queda solo para lectores de pantalla. */}
            <h1 className="cmp-sr-only">{t.searchKicker}</h1>
            {searchForm}
          </div>
        )}
        {submitted && cp && !apiConfigured ? (
          <div className="cmp-empty cmp-results">
            <h3>{t.unavailableTitle}</h3>
            <p>{t.unavailableText}</p>
          </div>
        ) : submitted && cp ? (
          <section className="cmp-results cmp-find-layout">
            <div className="cmp-find-head">
            <div className="cmp-results-head">
              <div>
                <span className="cmp-eyebrow">{loading ? t.searchingCount(answered, zoneStores.length) : t.results}</span>
                <h2 aria-live="polite">
                  {loading && results.length === 0
                    ? t.searching(submitted)
                    : t.resultsFor(results.length, submitted)}
                </h2>
              </div>
              <label className="cmp-sort">
                <span>{t.sort}</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="relevance">{t.sortRelevance}</option>
                  <option value="ppu">{t.sortPpu}</option>
                  <option value="price">{t.sortPrice}</option>
                  <option value="store">{t.sortStore}</option>
                </select>
              </label>
            </div>
            <div className={`cmp-progress${loading ? '' : ' is-done'}`} aria-hidden="true">
              <span style={{ width: `${(answered / Math.max(1, zoneStores.length)) * 100}%` }} />
            </div>

            </div>

            <aside className="cmp-find-side">
            <div className="cmp-find-side-head" aria-hidden="true">
              <p>{t.filterStores}</p>
              <span>{zoneStores.length}</span>
            </div>
            <div className="cmp-filter" role="group" aria-label={t.filterLabel}>
              <button type="button" className={`cmp-filter-all${storeFilter ? '' : ' is-on'}`} onClick={() => { setStoreFilter(null); setVisible(PAGE); }}>
                {t.filterAll}
              </button>
              {zoneStores.map((s) => {
                const n = byStore[s.key]?.length ?? 0;
                const isPending = pending.includes(s.key);
                const empty = !isPending && n === 0;
                return (
                  <button
                    type="button"
                    key={s.key}
                    className={`cmp-filter-store${storeFilter?.has(s.key) ? ' is-on' : ''}${empty ? ' is-empty' : ''}`}
                    aria-pressed={!!storeFilter?.has(s.key)}
                    onClick={() => toggleStore(s.key)}
                    disabled={empty}
                    title={s.name}
                  >
                    <img src={s.logo} alt="" width="22" height="22" />
                    <span>{s.name}</span>
                    <em>{isPending ? <span className="cmp-dot-pulse" /> : n}</em>
                  </button>
                );
              })}
            </div>
            </aside>

            <div className="cmp-find-main">
            {results.length > 0 ? (
              <>
                <div className="cmp-grid-cards" ref={gridRef}>
                  {withAds(results.slice(0, visible).map((p, i) => (
                    <ProductCard
                      key={p.uid}
                      index={i}
                      product={p}
                      isBest={p.ppu != null && results.length > 1 && p.ppu <= bestPpu[p.unit] + 0.0001}
                    />
                  )), gridCols)}
                  {loading && results.length < 8 && Array.from({ length: 4 }, (_, i) => <SkeletonCard key={`sk${i}`} />)}
                </div>
                {results.length > visible && (
                  <div className="cmp-more">
                    <button type="button" className="cmp-chip" onClick={() => setVisible((v) => v + PAGE)}>
                      {t.moreProducts} ({results.length - visible})
                    </button>
                  </div>
                )}
              </>
            ) : loading ? (
              <div className="cmp-grid-cards">{Array.from({ length: 8 }, (_, i) => <SkeletonCard key={i} />)}</div>
            ) : (
              <div className="cmp-empty">
                <span className="cmp-empty-icon"><Icon.search width="28" height="28" /></span>
                <h3>{failed.length === zoneStores.length ? t.searchFailed : t.notFound(submitted)}</h3>
                <p>{failed.length === zoneStores.length ? t.checkConnection : t.notFoundHint}</p>
                <div className="cmp-popular cmp-popular-center">
                  {failed.length === zoneStores.length
                    ? <button type="button" className="cmp-chip" onClick={() => runSearch(submitted)}>{t.retry}</button>
                    : t.popularItems.map((p) => <button type="button" key={p} className="cmp-chip" onClick={() => runSearch(p)}>{p}</button>)}
                </div>
              </div>
            )}
            {!loading && failed.length > 0 && failed.length < zoneStores.length && (
              <p className="cmp-note cmp-note-center">{t.couldNot(failed.map((k) => STORE_BY_KEY[k].name).join(', '))}</p>
            )}
            </div>
          </section>
        ) : isSearchPage ? (
          <div className="cmp-empty cmp-results">
            <span className="cmp-empty-icon"><Icon.search width="28" height="28" /></span>
            <h3>{t.searchEmptyTitle}</h3>
            <p>{t.searchEmptyText}</p>
            <div className="cmp-popular cmp-popular-center">
              {t.popularItems.map((p) => <button type="button" key={p} className="cmp-chip" onClick={() => runSearch(p)}>{p}</button>)}
            </div>
          </div>
        ) : (
          <>
            <KitchenPicks lang={t.lang} limit={4} />

            <section className="qh-section">
              <div className="qh-head">
                <p className="qh-kicker">{t.exploreEyebrow}</p>
                <h2 className="qh-title">{t.exploreTitle}</h2>
              </div>
              <div className="qh-cats">
                {t.categories.map((c) => (
                  <button type="button" key={c.label} className="qh-cat" onClick={() => runSearch(c.query)}>
                    <span className="qh-cat-emoji" aria-hidden="true">{c.emoji}</span>
                    <span className="qh-cat-label">{c.label}</span>
                    <span className="qh-arrow" aria-hidden="true"><Icon.arrow width="13" height="13" /></span>
                  </button>
                ))}
              </div>
            </section>

            <section className="qh-section">
              <div className="qh-head">
                <p className="qh-kicker">{t.howEyebrow}</p>
                <h2 className="qh-title">{t.howTitle}</h2>
              </div>
              <ol className="qh-steps">
                {t.steps.map(([head, text], i) => (
                  <li key={head}>
                    <span className="qh-step-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <h3>{head}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}

        <p className="cmp-disclaimer">
          {/* En un <span>: .cmp-disclaimer es flex y separaría los enlaces del texto. */}
          <span>{t.disclaimer} <a href={t.howDataHref}>{t.howData}</a> · <a href="mailto:contacto@quefalta.es">{t.reportError}</a>.</span>
        </p>
      </div>
      </>
      )}

      {showModal && (
        <PostalModal
          initial={cp}
          canClose
          onSave={saveZone}
          onClose={closeZone}
        />
      )}
    </div>
  );
}

export default function Comparador({ lang = 'es', mode = 'home' }) {
  return <LangProvider lang={lang}><ComparadorPage mode={mode} /></LangProvider>;
}
