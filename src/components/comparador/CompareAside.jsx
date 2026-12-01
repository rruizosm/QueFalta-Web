import { Fragment, useEffect, useState } from 'react';
import { AdCompare } from './AdInFeed.jsx';
import { STORE_BY_KEY } from '../../data/comparadorZonas.js';
import { findSimilar } from '../../lib/comparadorApi.js';
import { productLink } from '../../lib/productoApi.js';
import { useGeneratedIds } from '../../lib/fichas.js';
import { Icon, ProductImage, StoreLogo, UNIT_LABEL, fmt, ppuText } from './ui.jsx';
import { useT } from './i18n.jsx';

// Comparación de la ficha de producto: la opción más barata parecida de cada
// súper de la zona (izquierda) y el panel con la conclusión (derecha).

/** Panel negro: quién sale más barato, por cuánto y las cifras de la zona. */
function ZonePanel({ product, cp, rows, comparable, done, failed, onEditZone }) {
  const t = useT();
  // Solo hay ganador si se puede comparar con alguien por €/kg, €/l o unidad.
  const best = done && comparable.length > 1 ? comparable[0] : null;
  const next = best && comparable[1];
  const unit = best && UNIT_LABEL[best.unit];
  const mine = best && best.uid === product.uid;
  const saving = best && !mine && product.ppu != null ? product.ppu - best.ppu : 0;
  let gap = null;
  if (mine) {
    const diff = next.ppu - best.ppu;
    gap = diff > 0.005
      ? t.cmpPanelNext(`${fmt(diff)}/${unit}`, STORE_BY_KEY[next.store].name)
      : t.cmpPanelTie(STORE_BY_KEY[next.store].name);
  } else if (saving > 0.005) {
    gap = t.cmpPanelSave(`${fmt(saving)}/${unit}`, STORE_BY_KEY[product.store].name);
  }

  return (
    <div className="pf-zside">
      <aside className="pf-zpanel">
        <div aria-live="polite">
          <p className="pf-zkicker">{t.cmpPanelBest}</p>
          {best ? (
            <>
              <p className="pf-zstore">{STORE_BY_KEY[best.store].name}</p>
              <p className="pf-zprice">{fmt(best.ppu)}<span>/{unit}</span></p>
              {gap && <p className="pf-zgap">{gap}</p>}
              {!mine && <a className="pf-zproduct" href={productLink(best.store, best.id, t.lang)}>{best.label}</a>}
            </>
          ) : (
            <p className="pf-zgap">{!done ? (failed ? t.cmpFailed : t.cmpLoading) : t.cmpNotFound}</p>
          )}
        </div>

        <dl className="pf-zfacts">
          {done && rows.length > 1 && <div><dt>{t.cmpPanelStores}</dt><dd>{rows.length}</dd></div>}
          {best && comparable.length > 2 && <div><dt>{t.cmpPanelMax}</dt><dd>{ppuText(comparable[comparable.length - 1])}</dd></div>}
          <div>
            <dt>{t.cmpPanelCp}</dt>
            <dd>{cp} · <button type="button" onClick={onEditZone}>{t.cmpPanelChange}</button></dd>
          </div>
        </dl>

        <a className="cmp-btn cmp-btn-primary" href={t.download}>
          {t.cmpList}
          <Icon.arrow width="18" height="18" />
        </a>
        <p className="pf-zsmall">{t.cmpNote}</p>
      </aside>
    </div>
  );
}

// Un solo anuncio en el ranking, arriba del todo (decisión del usuario
// 2026-11-26). Antes iba además uno cada 3 precios en móvil, pero Google solo
// rellenaba el primero.

export default function CompareAside({ product, cp, zoneStores, exact = [], onEditZone, onCheaper, onRows }) {
  const t = useT();
  const [state, setState] = useState({ status: 'loading', rows: [product], failed: [], keys: [] });
  const [attempt, setAttempt] = useState(0);
  // Enlaces del ranking a la dirección limpia de cada ficha generada.
  useGeneratedIds((zoneStores ?? []).map((s) => s.key));

  useEffect(() => {
    if (!cp || !product) return undefined;
    const ctrl = new AbortController();
    setState({ status: 'loading', rows: [product], failed: [], keys: [] });
    findSimilar(product, { cp, stores: zoneStores.map((s) => s.key), signal: ctrl.signal, lang: t.lang })
      .then((res) => { if (res) setState({ status: 'done', ...res, for: `${cp}:${product.uid}:${product.price}` }); })
      .catch(() => { if (!ctrl.signal.aborted) setState((s) => ({ ...s, status: 'error', for: `${cp}:${product.uid}:${product.price}` })); });
    return () => ctrl.abort();
    // El producto cambia de objeto al refrescar su precio: basta con su uid y precio.
  }, [product?.uid, product?.price, cp, zoneStores, attempt, t.lang]);

  // La ficha usa las mismas filas para su resumen, veredicto y preguntas.
  useEffect(() => {
    if (state.status !== 'loading' && state.for === `${cp}:${product.uid}:${product.price}`) onRows?.({ for: state.for, rows: state.rows });
  }, [state]);

  // Avisa a la ficha si otra cadena tiene la opción más barata (por €/kg, €/l…),
  // para el botón «más barato en otro súper» bajo la foto.
  const exactKey = exact.map((r) => r.uid).join(',');
  useEffect(() => {
    if (!onCheaper) return;
    if (!cp || state.status !== 'done' || product.ppu == null) { onCheaper(null); return; }
    const all = [...state.rows, ...exact.filter((r) => !state.rows.some((x) => x.store === r.store))];
    const cheapest = all
      .filter((r) => r.ppu != null && r.store !== product.store)
      .sort((a, b) => a.ppu - b.ppu)[0];
    const saving = cheapest ? product.ppu - cheapest.ppu : 0;
    if (!cheapest || saving <= 0.005) { onCheaper(null); return; }
    onCheaper({
      row: cheapest,
      saving,
      pct: Math.round((saving / product.ppu) * 100),
      same: exact.some((r) => r.uid === cheapest.uid),
    });
  }, [state, cp, product?.uid, product?.ppu, exactKey]);

  const head = (
    <header className="pd-aside-head">
      <span className="cmp-eyebrow">{t.cmpEyebrow}</span>
      <h2>{t.pdNeedZoneTitle}</h2>
    </header>
  );

  if (!cp) {
    return (
      <aside className="pf-zpanel pf-zask">
        <div>
          <p className="pf-zkicker">{t.cmpEyebrow}</p>
          <h2>{t.pdNeedZoneTitle}</h2>
          <p className="pf-zgap">{t.pdNeedZoneText}</p>
        </div>
        <button type="button" className="cmp-btn cmp-btn-primary" onClick={onEditZone}>
          {t.pdNeedZoneCta}
          <Icon.arrow width="16" height="16" />
        </button>
      </aside>
    );
  }

  const { status, failed } = state;
  const done = status === 'done';
  // El mismo producto (EAN) entra en las cadenas donde el nombre no encontró nada.
  const exactUids = new Set(exact.map((r) => r.uid));
  const rows = done
    ? [...state.rows, ...exact.filter((r) => !state.rows.some((x) => x.store === r.store))]
      .sort((a, b) => (a.ppu != null && b.ppu != null ? a.ppu - b.ppu : a.price - b.price))
    : state.rows;
  const comparable = rows.filter((r) => r.ppu != null);
  const best = comparable[0] ?? rows[0];
  const max = Math.max(...comparable.map((r) => r.ppu), 0.0001);
  const missing = done ? zoneStores.filter((s) => !rows.some((r) => r.store === s.key) && !failed.includes(s.key)) : [];

  // Solo se avisa mientras carga o si falla; el resultado (más barato, ahorro…)
  // ya se ve en el propio ranking, sin bloque de veredicto.
  let verdict = null;
  if (status === 'error') {
    verdict = { cls: 'is-loading', icon: <Icon.search width="20" height="20" />, title: t.cmpFailed, sub: t.checkConnection, retry: true };
  } else if (!done) {
    verdict = { cls: 'is-loading', icon: <span className="cmp-spinner" />, title: t.cmpLoading, sub: t.cmpLooking(zoneStores.length) };
  }

  return (
    <>
      <div className="pf-zcol">
      {head}
      <div className="pd-aside-body">
        {verdict && (
          <div className={`cmp-verdict ${verdict.cls}`} aria-live="polite">
            <span className="cmp-verdict-icon">{verdict.icon}</span>
            <div>
              <strong>{verdict.title}</strong>
              <span>{verdict.sub}</span>
            </div>
            {verdict.retry && <button type="button" className="cmp-chip" onClick={() => setAttempt((n) => n + 1)}>{t.retry}</button>}
          </div>
        )}

        <ol className="cmp-rank">
          <AdCompare key="ad-top" />
          {rows.map((r, i) => {
            const diff = r.ppu != null && best.ppu != null ? r.ppu - best.ppu : 0;
            const isBest = done && rows.length > 1 && r.ppu != null && diff < 0.0001;
            const selected = r.uid === product.uid;
            const Row = selected ? 'div' : 'a';
            return (
              <Fragment key={r.uid}>
              <li id={`cmp-row-${r.uid}`} className={`cmp-rank-row${isBest ? ' is-best' : ''}${selected ? ' is-selected' : ' is-link'}`}>
                <Row className="cmp-rank-link" {...(selected ? {} : { href: productLink(r.store, r.id, t.lang) })}>
                  <span className="cmp-rank-pos">{i + 1}</span>
                  <div className="cmp-rank-thumb">
                    <ProductImage src={r.image} />
                    <span className="cmp-rank-logo"><StoreLogo store={r.store} size={22} /></span>
                  </div>
                  <div className="cmp-rank-info">
                    <div className="cmp-rank-top">
                      <span className="cmp-rank-store">{STORE_BY_KEY[r.store].name}</span>
                      {isBest && <span className="cmp-badge cmp-badge-best">{t.cmpCheapest}</span>}
                      {selected && !isBest && <span className="cmp-badge cmp-badge-mine">{t.cmpYours}</span>}
                      {exactUids.has(r.uid) && <span className="cmp-badge cmp-badge-mine">{t.pdSameBadge}</span>}
                    </div>
                    <span className="cmp-rank-name">{r.label}{r.format ? ` · ${r.format}` : ''}</span>
                    {r.ppu != null && (
                      <span className="cmp-rank-bar" aria-hidden="true">
                        <span style={{ width: `${Math.max(14, (r.ppu / max) * 100)}%` }} />
                      </span>
                    )}
                  </div>
                  <div className="cmp-rank-price">
                    <strong>{fmt(r.price)}</strong>
                    {ppuText(r) && <span>{ppuText(r)}</span>}
                    {diff > 0.005 && <em>+{fmt(diff)}</em>}
                  </div>
                </Row>
              </li>
              </Fragment>
            );
          })}
          {status === 'loading' && Array.from({ length: 3 }, (_, i) => (
            <li key={`s${i}`} className="cmp-rank-row cmp-skel" aria-hidden="true">
              <span className="cmp-skel-block" style={{ width: 52, height: 52, borderRadius: 12 }} />
              <div className="cmp-rank-info">
                <span className="cmp-skel-block" style={{ width: '35%', height: 12 }} />
                <span className="cmp-skel-block" style={{ width: '80%', height: 10, marginTop: 8 }} />
              </div>
              <span className="cmp-skel-block" style={{ width: 52, height: 18 }} />
            </li>
          ))}
        </ol>

        {missing.length > 0 && (
          <div className="cmp-missing">
            <span>{t.cmpMissing}</span>
            <div>{missing.map((s) => <StoreLogo key={s.key} store={s.key} size={22} />)}</div>
          </div>
        )}
        {failed.length > 0 && (
          <p className="cmp-note">{t.cmpCouldNotNow(failed.map((k) => STORE_BY_KEY[k].name).join(', '))}</p>
        )}
      </div>
      </div>

      <ZonePanel product={product} cp={cp} rows={rows} comparable={comparable} done={done} failed={status === 'error'} onEditZone={onEditZone} />
    </>
  );
}
