import { useEffect, useState } from 'react';
import { STORES, STORE_BY_KEY } from '../../data/comparadorZonas.js';
import { apiConfigured } from '../../lib/comparadorApi.js';
import {
  fetchPriceChange, fetchProductDetail, findSameEan, parseProductPath, parseProductQuery, productPath,
} from '../../lib/productoApi.js';
import { isGenerated, loadGenerated } from '../../lib/fichas.js';
import { productCrumbs } from '../../lib/migas.js';
import { productName, zonePage } from '../../lib/fichaProducto.js';
import { AdTop, AdWide } from '../comparador/AdInFeed.jsx';
import ZoneCompare from '../comparador/ZoneCompare.jsx';
import Ficha, { watchBlocks } from './Ficha.jsx';
import { fetchHistories } from '../../lib/historicoPrecios.js';
import { textos } from '../../lib/fichaTextos.js';
import { LISTA_EVENT } from '../../lib/listaCompra.js';

// Ficha de los productos SIN página propia (/producto/?p=<súper>/<id>, noindex):
// el mismo diseño que las fichas generadas (Ficha.jsx), con los datos leídos en
// el navegador. Si el producto tiene ficha generada, salta a su dirección limpia.
//   · comparación: el mismo producto (EAN) en todas las cadenas, con precios de
//     referencia; por código postal, la isla de siempre (ZoneCompare).
//   · historial: el último cambio de precio, si la cadena lo guarda.

const today = () => new Date().toISOString().slice(0, 10);

function Skeleton() {
  return (
    <div className="pf" aria-hidden="true">
      <div className="pf-hero" style={{ marginTop: 36 }}>
        <div className="pf-media"><span className="cmp-skel-block" style={{ width: '60%', height: '60%' }} /></div>
        <div className="pf-summary">
          <span className="cmp-skel-block" style={{ width: '30%', height: 28 }} />
          <span className="cmp-skel-block" style={{ width: '90%', height: 40, marginTop: 18 }} />
          <span className="cmp-skel-block" style={{ width: '40%', height: 52, marginTop: 24 }} />
        </div>
      </div>
    </div>
  );
}

function Missing({ error, lang }) {
  const T = textos(lang);
  return (
    <div className="pf">
      <section className="pf-section">
        <div className="pf-head">
          <p className="pf-kicker">{T.kickerProduct}</p>
          <h1 className="pf-h2">{error ? T.loadErrorTitle : T.goneTitle}</h1>
          <p className="pf-lead">{error ? T.loadErrorText : T.goneText}</p>
        </div>
        <p className="pf-links"><a className="pf-btn pf-btn-main" href={T.home}>{T.searchOther}</a></p>
      </section>
    </div>
  );
}

export default function FichaClient({ lang = 'es' }) {
  const [state, setState] = useState({ status: 'loading' });
  // Datos del código postal del visitante (los trae ZoneCompare).
  const [zone, setZone] = useState(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const route = parseProductQuery(window.location.search) ?? parseProductPath(window.location.pathname);
    if (!route || !apiConfigured) { setState({ status: route ? 'error' : 'missing' }); return undefined; }
    (async () => {
      // Con ficha generada (indexable): a su dirección limpia.
      await loadGenerated(route.store).catch(() => {});
      // En catalán, solo si la ficha generada tiene versión catalana.
      const clean = isGenerated(route.store, route.id) ? productPath(route.store, route.id, lang) : null;
      if (clean && !clean.includes('?p=')) { window.location.replace(clean); return; }

      const detail = await fetchProductDetail(route.store, route.id, { lang, signal: ctrl.signal });
      if (!detail) { setState({ status: 'missing' }); return; }
      const [same, history, series] = await Promise.all([
        findSameEan(detail, { stores: STORES.map((s) => s.key), lang, signal: ctrl.signal }).catch(() => []),
        fetchPriceChange(route.store, route.id, { signal: ctrl.signal }),
        fetchHistories(route.store, [route.id], { signal: ctrl.signal }).catch(() => new Map()),
      ]);
      // Las filas de «mismo producto» enlazan a la ficha limpia cuando existe.
      await Promise.all([...new Set(same.map((r) => r.store))].map((s) => loadGenerated(s).catch(() => {})));
      // El historial es del precio de la tabla: no vale si se muestra uno de oferta o regional.
      const c = history.change;
      const change = c && Math.abs(c.now - detail.price) < 0.005 ? { was: c.was, at: c.at } : null;
      const page = {
        kind: same.length ? undefined : 'solo',
        store: route.store,
        id: route.id,
        detail: { ...detail, change },
        history: series.get(String(route.id)) ?? null,
        same,
        similar: [],
        similarStores: 0,
        related: [],
      };
      setState({ status: 'done', page, changeKnown: history.known });
    })().catch(() => { if (!ctrl.signal.aborted) setState({ status: 'error' }); });
    return () => ctrl.abort();
  }, []);

  const { status, page } = state;
  const name = page ? productName(page) : null;

  useEffect(() => {
    if (status !== 'done') return undefined;
    window.dispatchEvent(new Event(LISTA_EVENT)); // el botón «Añadir a la lista» acaba de pintarse
    document.title = textos(lang).docTitle(name, STORE_BY_KEY[page.store].name);
    return watchBlocks();
  }, [status]);

  if (status === 'loading') return <Skeleton />;
  if (status !== 'done') return <Missing error={status === 'error'} lang={lang} />;

  const { info, nutritionIndex, ...light } = page.detail;
  return (
    <Ficha
      page={zone ? zonePage(page, zone) : page}
      local={zone ? { cp: zone.cp, inZone: zone.inZone } : null}
      name={name}
      updated={today()}
      crumbs={productCrumbs({ store: page.store, label: name, lang })}
      lang={lang}
      changeKnown={state.changeKnown && (!zone || Math.abs(zone.detail.price - page.detail.price) < 0.005)}
      adWide={<AdWide />}
      adTop={<AdTop className="pd-ad pf-ad-rect" rect />}
      adHistory={<><AdWide /><AdTop className="pd-ad pf-ad-rect" rect /></>}
      adCompare={<><AdWide /><AdTop className="pd-ad pf-ad-rect" rect /></>}
      adNutrition={<AdTop className="pd-ad pf-ad-rect" rect />}
      zone={<ZoneCompare product={light} onZone={setZone} lang={lang} />}
    />
  );
}
