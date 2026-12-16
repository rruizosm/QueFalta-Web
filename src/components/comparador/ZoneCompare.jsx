import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { apiConfigured } from '../../lib/comparadorApi.js';
import { fetchProductDetail, findSameEan } from '../../lib/productoApi.js';
import { markGenerated } from '../../lib/fichas.js';
import { zonePage } from '../../lib/fichaProducto.js';
import { zoneStoresForPostalCode } from '../../lib/zonasCp.js';
import { Answer, Blocks, CardPrice, Faqs, HeroPrice, HeroVerdict, PriceStats, watchBlocks } from '../ficha/Ficha.jsx';
import CompareAside from './CompareAside.jsx';
import PostalModal, { readCp, saveCp, useCpChange } from './PostalModal.jsx';
import { LangProvider } from './i18n.jsx';

// Parte interactiva de la ficha: todo lo que depende del código postal del
// visitante. Pide el precio del producto y la comparación de su zona y se los
// da a la ficha:
//  · ficha generada (HTML de Astro, sin JavaScript): vuelve a pintar las piezas
//    marcadas con data-zone (precio, resumen, bloques, historial, preguntas) y
//    los precios de los relacionados de la misma cadena;
//  · ficha pintada en el navegador (FichaClient): se los pasa por `onZone`.

const today = () => new Date().toISOString().slice(0, 10);

/** Pinta `node` en un elemento de la página estática (una raíz de React por elemento). */
function paint(el, node) {
  if (!el) return;
  el.qfRoot ??= createRoot(el);
  el.qfRoot.render(node);
}

/** Vuelve a pintar las piezas de la ficha estática con los datos de la zona. */
function usePaintStatic(painted, name, lang) {
  const stop = useRef(null);
  useEffect(() => {
    if (!painted) return undefined;
    const zone = (key) => document.querySelector(`[data-zone="${key}"]`);
    const props = { ...painted, name, lang, updated: today() };
    document.getElementById('comparar')?.classList.add('is-zoned');
    // El aviso del historial es del precio de referencia: fuera si en la zona es otro.
    const tag = document.querySelector('.ph-tag');
    if (tag) tag.hidden = !painted.sameAsReference;
    paint(zone('hero'), <HeroPrice {...props} />);
    paint(zone('verdict'), <HeroVerdict {...props} />);
    paint(zone('answer'), <Answer {...props} />);
    paint(zone('blocks'), <Blocks {...props} />);
    paint(zone('stats'), <PriceStats {...props} changeKnown={!!painted.page.detail.change} />);
    paint(zone('faq'), <Faqs {...props} />);
    // Los bloques son enlaces nuevos: hay que volver a vigilarlos.
    const timer = setTimeout(() => { stop.current?.(); stop.current = watchBlocks(); }, 100);
    return () => clearTimeout(timer);
  }, [painted]);
}

/** Precios de la zona en las tarjetas de relacionados de la misma cadena. */
function useRelatedPrices(enabled, store, cp, lang) {
  useEffect(() => {
    if (!enabled || !cp || !apiConfigured) return undefined;
    const ctrl = new AbortController();
    for (const el of document.querySelectorAll('[data-price]')) {
      fetchProductDetail(store, el.dataset.price, { cp, lang, signal: ctrl.signal })
        .then((d) => { if (d && !ctrl.signal.aborted) paint(el, <CardPrice product={d} />); })
        .catch(() => {});
    }
    return () => ctrl.abort();
  }, [enabled, cp]);
}

function Zone({ product, page, name, onZone, lang }) {
  const [ready, setReady] = useState(false);
  const [cp, setCp] = useState(null);
  const [editing, setEditing] = useState(false);
  useCpChange(setCp);
  const [loaded, setLoaded] = useState(null); // { cp, detail }
  const [exact, setExact] = useState(null); // { for, rows }
  const [similar, setSimilar] = useState(null); // { for, rows }

  useEffect(() => { setCp(readCp()); setReady(true); }, []);

  // «Ver el de mi zona» y «Cambiar», junto al precio, abren el código postal.
  useEffect(() => {
    const open = (e) => {
      if (!e.target.closest?.('[data-cp-edit]')) return;
      e.preventDefault();
      setEditing(true);
    };
    document.addEventListener('click', open);
    return () => document.removeEventListener('click', open);
  }, []);

  // Súpers con tienda cerca del CP (directorio de tiendas, lib/zonasCp.js).
  const [zone, setZone] = useState(null); // { cp, stores }
  useEffect(() => {
    if (!cp) return undefined;
    let live = true;
    zoneStoresForPostalCode(cp).then((stores) => { if (live) setZone({ cp, stores }); });
    return () => { live = false; };
  }, [cp]);
  const zoneReady = !cp || zone?.cp === cp;
  const zoneStores = useMemo(() => (cp && zone?.cp === cp ? zone.stores : []), [cp, zone]);
  const inZone = !cp || zoneStores.some((s) => s.key === product.store);
  const current = !!cp && zoneReady && loaded?.cp === cp;
  const detail = current ? loaded.detail : product;
  const key = `${cp}:${detail.uid}:${detail.price}`;

  // Precio del producto en la zona (o el de referencia, fuera de zona).
  useEffect(() => {
    if (!cp || !zoneReady || !apiConfigured) return undefined;
    const ctrl = new AbortController();
    fetchProductDetail(product.store, product.id, { cp: inZone ? cp : null, lang, signal: ctrl.signal })
      .then((d) => { if (d) setLoaded({ cp, detail: d }); })
      .catch(() => {});
    return () => ctrl.abort();
  }, [cp, zoneReady, inZone]);

  // El mismo producto (EAN) en las cadenas de la zona.
  useEffect(() => {
    if (!current || !apiConfigured) return undefined;
    if (!detail.ean) { setExact({ for: key, rows: [] }); return undefined; }
    const ctrl = new AbortController();
    findSameEan(detail, { cp, stores: zoneStores.map((s) => s.key), lang, signal: ctrl.signal })
      .then((rows) => { if (!ctrl.signal.aborted) setExact({ for: key, rows }); })
      .catch(() => { if (!ctrl.signal.aborted) setExact({ for: key, rows: [] }); });
    return () => ctrl.abort();
  }, [current, key]);

  const exactRows = useMemo(() => (exact?.for === key ? exact.rows : []), [exact, key]);

  // Datos de la zona al completo: se entregan a la ficha.
  const data = useMemo(() => {
    if (!current || exact?.for !== key || similar?.for !== key) return null;
    return { cp, detail: loaded.detail, exact: exact.rows, similar: similar.rows, inZone };
  }, [current, key, exact, similar]);

  useEffect(() => { if (data) onZone?.(data); }, [data]);
  const painted = useMemo(() => (data && !onZone
    ? { page: zonePage(page, data), local: { cp: data.cp, inZone: data.inZone }, sameAsReference: Math.abs(data.detail.price - product.price) < 0.005 }
    : null), [data]);
  usePaintStatic(painted, name, lang);
  useRelatedPrices(!onZone && inZone, product.store, cp, lang);

  useEffect(() => {
    document.documentElement.classList.toggle('cmp-locked', editing);
    return () => document.documentElement.classList.remove('cmp-locked');
  }, [editing]);

  const save = (value) => {
    saveCp(value);
    setCp(value);
    setEditing(false);
  };

  return (
    <div className="cmp pf-zone-inner">
      {ready && zoneReady && (!cp || current || !apiConfigured) ? (
        <CompareAside product={detail} cp={cp} zoneStores={zoneStores} exact={exactRows} onEditZone={() => setEditing(true)} onRows={setSimilar} />
      ) : (
        <div className="pf-zwait">
          <span className="cmp-skel-block" style={{ display: 'block', width: '100%', height: 180 }} />
          {/* Si el precio no llega, el código postal se puede cambiar igual. */}
          {ready && cp && (
            <button type="button" className="pf-pill" onClick={() => setEditing(true)}>
              {lang === 'ca' ? `Codi postal ${cp} · Canviar` : `Código postal ${cp} · Cambiar`}
            </button>
          )}
        </div>
      )}
      {editing && <PostalModal initial={cp} canClose onSave={save} onClose={() => setEditing(false)} />}
    </div>
  );
}

/**
 * `product`: el producto sin la ficha (`info`). En las fichas generadas, `page`
 * (tipo y marca propia) y `name` permiten rehacer los textos con la zona.
 */
export default function ZoneCompare({ product, page = {}, name = '', generated, onZone = null, lang = 'es' }) {
  // Las fichas que pinta el ranking enlazan a su dirección limpia (lib/fichas.js).
  markGenerated(generated);
  const base = { ...page, store: product.store, detail: product };
  return <LangProvider lang={lang}><Zone product={product} page={base} name={name} onZone={onZone} lang={lang} /></LangProvider>;
}
