import { STORE_BY_KEY } from '../../data/comparadorZonas.js';
import { largeImage, nutritionTable, productImageAlt, productPath } from '../../lib/productoApi.js';
import { catalogPath } from '../../lib/rutas.js';
import { CATALOG_OFFERS, offersPagePath } from '../../lib/ofertas.js';
import { dropsPagePath, hasDrops } from '../../lib/bajadas.js';
import { euro } from '../../lib/preciosFormato.js';
import {
  compareRows, directAnswer, formatSize, formatsOf, isAlt, isZonePrice, lastChange, packSize, ppuOf, prettyBrand, productFaqs, referenceRegion, storeName, unitWord, verdict,
} from '../../lib/fichaProducto.js';
import { textos } from '../../lib/fichaTextos.js';
import { awinLink } from '../../data/afiliados.js';
import { REGIONAL_STORES } from '../../lib/comparadorApi.js';
import HistorialPrecio, { historyBlock, priceHistory } from './HistorialPrecio.jsx';
import FoodIndexCard from '../comparador/FoodIndexCard.jsx';
import { LangProvider } from '../comparador/i18n.jsx';

// Ficha de producto (rediseño 01-12-2026, DESIGN.md + docs/PROPUESTA-FICHA-PRODUCTO.md).
// Un solo componente para TODOS los productos, en castellano y catalán (`lang`):
//  · fichas generadas e indexables (/supermercados/<cadena>/p/<slug>/ y
//    /ca/supermercats/…): Astro lo pinta al compilar, sin hidratar (cero
//    JavaScript), con las islas en `zone`, `adWide` y `adTop` (slots de Astro);
//  · el resto (/producto/?p=…, /ca/producte/?p=…, noindex): FichaClient lo pinta
//    en el navegador.
// Qué se indexa es otra decisión (lib/productoSeo.js): el diseño es el mismo.
// Textos: lib/fichaTextos.js.
//
// `page`: { kind ('own' | 'solo' | undefined = mismo EAN), store, id, detail,
// same, similar, similarStores, related, ownBrand }. `changeKnown`: se ha
// consultado el historial de precio (si no, no se dice «sin cambios»).

const size$ = (d) => packSize(d) ?? d.format ?? '';

const Arrow = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

/* ─────────── Piezas que dependen del precio ───────────
 * Se pintan con los precios de referencia al compilar y, con el código postal del
 * visitante, se vuelven a pintar con los de su zona (comparador/ZoneCompare.jsx). */

export function HeroPrice({ page, updated, local = null, lang = 'es' }) {
  const T = textos(lang);
  const d = page.detail;
  const sName = storeName(page.store);
  const ppu = ppuOf(d);
  const region = referenceRegion(page.store, lang);
  let note = region ? T.refIn(region) : '';
  if (local) {
    if (!local.inZone) note = `. ${T.notInCp(sName, local.cp)}`;
    else if (isZonePrice(d, local)) note = T.forCp(local.cp);
    else note = `. ${REGIONAL_STORES.has(page.store) ? T.refForCp(local.cp) : T.onePrice}`;
  }
  return (
    <>
      <div className="pf-price">
        <strong>{euro(d.price)}</strong>
        {d.offer?.was && <s>{euro(d.offer.was)}</s>}
        {ppu && <span>{ppu}</span>}
      </div>
      <p className="pf-date">
        {T.priceOn(sName)} <time dateTime={updated}>{T.date(updated)}</time>{note}.
        {/* El enlace solo tiene sentido donde el precio cambia con la zona. */}
        {(local || region) && <>{' '}<a href="#zona" data-cp-edit="">{local ? T.changeCp : T.myZone}</a></>}
      </p>
    </>
  );
}

/** Bloque azul «El más barato…»: va bajo el anuncio de la cabecera (data-zone="verdict"). */
export function HeroVerdict({ page, local = null, lang = 'es' }) {
  const T = textos(lang);
  const v = verdict(page, lang);
  if (!v) return null;
  return (
    <a className={`pf-verdict${v.cheapest ? ' is-best' : ''}`} href={v.href ?? '#comparar'}>
      {/* Con la zona no se ve la tabla de «mismo producto»: se dice a qué se refiere. */}
      <span>{local && !isAlt(page) ? `${T.sameProduct}: ${v.text.charAt(0).toLowerCase()}${v.text.slice(1)}` : v.text}</span>
      <span className="pf-arrow" aria-hidden="true"><Arrow /></span>
    </a>
  );
}

export function Answer({ page, name, updated, lang = 'es' }) {
  return (
    <>
      <p className="pf-kicker">{textos(lang).summary}</p>
      <p>{directAnswer(page, name, updated, lang)}</p>
    </>
  );
}

function blockList(page, name, updated, lang) {
  const T = textos(lang);
  const d = page.detail;
  const rows = compareRows(page);
  const change = lastChange(d);
  const faqs = productFaqs(page, name, updated, lang);
  const formats = formatsOf(page);
  const nutriScore = d.nutriScore && /^[A-E]$/.test(d.nutriScore) ? d.nutriScore : null;
  const hasNutrition = !!(d.info.nutrition || d.info.ingredients || d.info.allergens || d.nutritionIndex || d.glutenFree);
  // Al repintar por código postal la serie no viaja: llega ya resumida (historyTop).
  const history = priceHistory(page);
  const top = page.historyTop ?? (history && historyBlock(history, lang));
  const items = [
    { id: 'comparar', label: T.bCompare, sub: isAlt(page) ? (rows.length > 1 ? T.bAlt(page.similarStores) : T.bZone) : T.bStores(rows.length) },
    ...(formats.length ? [{ id: 'formatos', label: T.bFormats, sub: T.bFormatsSub(formats.length) }] : []),
    { id: 'precio', label: T.bPrice, sub: change ? T.bChange(change.down, change.pct) : (ppuOf(d) ?? T.bPriceNow) },
    ...(hasNutrition ? [{ id: 'nutricion', label: T.bNutrition, sub: nutriScore ? `Nutri-Score ${nutriScore}` : T.bNutritionSub }] : []),
    ...(faqs.length ? [{ id: 'preguntas', label: T.bFaq, sub: T.bFaqSub(faqs.length) }] : []),
  ];
  if (!top) return items;
  const price = items.find((b) => b.id === 'precio');
  return [{ ...price, ...top }, ...items.filter((b) => b !== price)];
}

export function Blocks({ page, name, updated, lang = 'es' }) {
  return blockList(page, name, updated, lang).map((b) => (
    <a key={b.id} className="pf-block" href={`#${b.id}`} data-block={b.id}>
      <span className="pf-block-label">{b.label}</span>
      <span className="pf-block-sub">{b.sub}</span>
      <span className="pf-arrow" aria-hidden="true"><Arrow /></span>
    </a>
  ));
}

export function PriceStats({ page, updated, changeKnown = true, lang = 'es' }) {
  const T = textos(lang);
  const d = page.detail;
  const ppu = ppuOf(d);
  const change = lastChange(d);
  return (
    <dl className="pf-stats">
      <div>
        <dt>{T.priceNow}</dt>
        <dd><strong>{euro(d.price)}</strong>{d.offer?.was && <s>{euro(d.offer.was)}</s>}</dd>
        <p>{T.onDate(T.date(updated))}</p>
      </div>
      {ppu && (
        <div>
          <dt>{T.perUnit(unitWord(d.unit, lang))}</dt>
          <dd><strong>{ppu}</strong></dd>
          <p>{T.toCompare}</p>
        </div>
      )}
      {(change || changeKnown) && (
        <div>
          <dt>{T.lastChange}</dt>
          {change ? (
            <>
              <dd><strong className={change.down ? 'is-down' : 'is-up'}>{change.down ? '−' : '+'}{change.pct} %</strong></dd>
              <p>{T.changed(change.down, T.date(change.at), euro(change.was))}</p>
            </>
          ) : (
            <>
              <dd><strong>—</strong></dd>
              <p>{T.noChange}</p>
            </>
          )}
        </div>
      )}
    </dl>
  );
}

export function Faqs({ page, name, updated, local = null, lang = 'es' }) {
  return productFaqs(page, name, updated, lang, local).map((f, i) => (
    <details key={f.q} open={i === 0}>
      <summary>{f.q}<span className="pf-faq-icon" aria-hidden="true" /></summary>
      <p>{f.a}</p>
    </details>
  ));
}

export function CardPrice({ product: r }) {
  return <>{euro(r.price)}{r.ppu != null && <span>{euro(r.ppu)}/{r.unit}</span>}</>;
}

export default function Ficha({
  page, name, updated, category = null, crumbs = [], changeKnown = true, zone = null, adWide = null, adTop = null, adHistory = null, adCompare = null, adNutrition = null, lang = 'es', local = null,
}) {
  const T = textos(lang);
  const cestaHref = awinLink('ficha-producto');
  const { kind, store, same = [], similarStores = 0, related = [] } = page;
  const d = page.detail;
  const own = kind === 'own';
  const alt = isAlt(page);
  const store$ = STORE_BY_KEY[store];
  const sName = storeName(store);
  const catalog = catalogPath(store, lang);
  const image = largeImage(d.image);
  const brand = prettyBrand(own ? page.ownBrand : d.brand);
  const size = packSize(d);
  const word = unitWord(d.unit, lang);
  const rows = compareRows(page);
  const best = rows[0];
  const faqs = productFaqs(page, name, updated, lang, local);
  const formats = formatsOf(page);
  const formatRows = formats.length ? [{ ...d, self: true }, ...formats].sort((a, b) => a.ppu - b.ppu || a.price - b.price) : [];
  const nutrition = nutritionTable(d.info.nutrition);
  const hasNutrition = !!(d.info.nutrition || d.info.ingredients || d.info.allergens || d.nutritionIndex || d.glutenFree);
  const nutriScore = d.nutriScore && /^[A-E]$/.test(d.nutriScore) ? d.nutriScore : null;
  const offersHref = CATALOG_OFFERS[store] ? offersPagePath(store, lang) : null;
  const dropsHref = hasDrops(store) ? dropsPagePath(store, lang) : null;
  const date = T.date(updated);
  const history = priceHistory(page);
  const priceLinks = (
    <p className="pf-links">
      {offersHref && <a className="pf-btn" href={offersHref}>{T.offersOf(sName)}</a>}
      {dropsHref && <a className="pf-btn" href={dropsHref}>{T.dropsOf(sName)}</a>}
      <a className="pf-btn" href={catalog}>{T.catalogOf(sName)}</a>
    </p>
  );

  const F = T.facts;
  const facts = [
    [F.store, sName],
    [F.brand, brand],
    [F.format, [d.format, size && d.format?.includes(size) ? null : size].filter(Boolean).join(' · ') || null],
    [F.denomination, d.info.denomination],
    [F.category, d.category],
    [F.ean, d.ean],
    [F.operator, d.info.operator],
    [F.origin, d.info.origin],
    [F.conservation, d.info.conservation],
    [F.preparation, d.info.preparation],
  ].filter(([, value]) => value);

  return (
    <div className="pf">
      {adWide}

      <nav className="pf-crumbs" aria-label={T.crumbsLabel}>
        <ol>
          {crumbs.map((c, i) => (
            <li key={i}>{c.url ? <a href={c.url}>{c.name}</a> : <span aria-current="page">{c.name}</span>}</li>
          ))}
        </ol>
      </nav>

      {/* Cabecera: foto + resumen */}
      <header className="pf-hero">
        <div className="pf-media">
          {image
            ? <img data-zoom tabIndex={0} src={image} alt={productImageAlt(d, sName, lang)} width="600" height="600" decoding="async" fetchPriority="high" />
            : <span className="pf-noimg" aria-hidden="true" />}
          {d.offer?.badge && <span className="pf-badge">{d.offer.badge}</span>}
        </div>

        <div className="pf-summary">
          <a className="pf-store" href={catalog}>
            <img src={store$.logo} alt="" width="22" height="22" />
            <span>{sName}</span>
          </a>
          <h1 className="pf-title">{name}</h1>
          <p className="pf-meta">
            {brand && <span className="pf-meta-hi">{brand}</span>}
            {size && <span>{size}</span>}
            {category ? <a href={category.url}>{category.name}</a> : d.category && <span>{d.category}</span>}
          </p>

          <div data-zone="hero"><HeroPrice page={page} updated={updated} local={local} lang={lang} /></div>
          {adTop}
          <div data-zone="verdict"><HeroVerdict page={page} local={local} lang={lang} /></div>

          {(nutriScore || d.glutenFree || d.promo) && (
            <p className="pf-tags">
              {nutriScore && <a className={`pf-ns is-${nutriScore.toLowerCase()}`} href="#nutricion">Nutri-Score <strong>{nutriScore}</strong></a>}
              {d.glutenFree && <span className="pf-tag">{T.glutenFree}</span>}
              {d.promo && <span className="pf-tag pf-tag-hi">{d.promo}</span>}
            </p>
          )}
          {d.promoText && <p className="pf-promo">{d.promoText}</p>}

          <div className="pf-actions">
            {/* Lo atiende components/lista/ListaCompra.astro (sin hidratar la ficha). */}
            <button type="button" className="pf-btn pf-btn-main pf-add" data-lista-add={`${store}/${d.id}`} data-name={name}>
              <span className="pf-add-off">{T.addToList}</span>
              <span className="pf-add-on">✓ {T.inList}</span>
            </button>
            {d.affiliateUrl ? (
              // Enlace de Awin sin modificar (condición del programa de Carrefour).
              <a className="pf-btn" href={d.affiliateUrl} target="_blank" rel="sponsored nofollow noopener" data-merchant={store} data-item={d.id} data-track-loc="ficha-producto">{T.seeIn(sName)} <span aria-hidden="true">↗</span></a>
            ) : d.storeUrl && (
              <a className="pf-btn" href={d.storeUrl} target="_blank" rel="noopener noreferrer nofollow">{T.seeIn(sName)} <span aria-hidden="true">↗</span></a>
            )}
          </div>
          {d.affiliateUrl && (
            <p className="pf-aff">
              {/* Con enlace propio (AWIN_LINKS['ficha-producto']) es un enlace; si no, solo texto. */}
              {cestaHref
                ? <a href={cestaHref} target="_blank" rel="sponsored nofollow noopener" data-merchant={store} data-item="ficha-cesta" data-track-loc="ficha-producto">{T.completeBasket(sName)}</a>
                : T.completeBasket(sName)}. {T.affiliateNote}
            </p>
          )}
        </div>
      </header>

      {/* Respuesta directa */}
      <section className="pf-answer" aria-label={T.summary} data-zone="answer">
        <Answer page={page} name={name} updated={updated} lang={lang} />
      </section>

      {/* Bloques de navegación: bajan a cada sección */}
      <nav className="pf-blocks" style={{ '--n': blockList(page, name, updated, lang).length }} aria-label={T.sections} data-zone="blocks">
        <Blocks page={page} name={name} updated={updated} lang={lang} />
      </nav>

      {/* Historial de precio: sustituye a la sección de precio de más abajo */}
      {history && <HistorialPrecio history={history} page={page} name={name} updated={updated} links={priceLinks} ad={adHistory} lang={lang} />}

      {/* Sobre este producto: texto redactado con la ficha de la cadena y Open Food Facts */}
      {d.info?.about && (
        <section className="pf-about" id="sobre" aria-labelledby="sobre-title">
          <h2 className="pf-about-title" id="sobre-title">{T.aboutTitle}</h2>
          {d.info.about.split('\n').filter(Boolean).map((p, i) => <p key={i} className="pf-text">{p}</p>)}
          <p className="pf-small">{T.aboutNote(sName)}</p>
        </section>
      )}

      {/* ¿Dónde está más barato? */}
      <section className={`pf-section${local ? ' is-zoned' : ''}`} id="comparar" aria-labelledby="comparar-title">
        <div className="pf-head">
          <p className="pf-kicker">{T.bCompare}</p>
          <h2 className="pf-h2" id="comparar-title">{T.compareTitle}</h2>
          <p className="pf-lead">
            {!alt ? T.leadSame(rows.length) : rows.length < 2 ? T.leadNone : T.leadAlt(own, sName, word)}
          </p>
        </div>

        {adCompare}

        {rows.length > 1 && (
          <ol className="pf-rank">
            {rows.map((r, i) => {
              const diff = alt ? r.ppu - best.ppu : r.price - best.price;
              const isBest = i === 0 || diff < 0.005;
              const href = r.self ? null : productPath(r.store, r.id, lang);
              return (
                <li key={`${r.store}:${r.id}`} className={`pf-row${isBest ? ' is-best' : ''}${r.self ? ' is-self' : ''}`}>
                  <span className="pf-row-pos">{i + 1}</span>
                  <img className="pf-row-logo" src={STORE_BY_KEY[r.store].logo} alt="" width="28" height="28" loading="lazy" />
                  <div className="pf-row-info">
                    <p className="pf-row-top">
                      <span className="pf-row-store">{storeName(r.store)}</span>
                      {r.self && <span className="pf-chip pf-chip-ink">{T.thisOne}</span>}
                      {!r.self && <span className={`pf-chip${r.same ? ' pf-chip-ink' : ''}`}>{r.same ? T.sameProduct : T.alternative}</span>}
                      {isBest && <span className="pf-chip pf-chip-hi">{T.cheapest}</span>}
                    </p>
                    {href ? <a className="pf-row-name" href={href}>{r.label}</a> : <span className="pf-row-name">{r.self ? name : r.label}</span>}
                    {r.format && <span className="pf-row-format">{r.format}</span>}
                  </div>
                  <div className="pf-row-price">
                    <strong>{alt ? ppuOf(r) : euro(r.price)}</strong>
                    <span>{alt ? euro(r.price) : ppuOf(r)}</span>
                    {diff > 0.005 && <em>+{alt ? `${euro(diff)}/${r.unit}` : euro(diff)}</em>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {rows.length > 1 && (
          <p className="pf-note">
            {T.refNote(date)}
            {alt && T.altNote}
            {/* El listado de marca blanca solo existe en castellano. */}
            {own && <> <a href={`${catalogPath(store, 'es')}marca-blanca/`}>{T.moreOwn(sName)}</a>.</>}
          </p>
        )}

        <div className="pf-zone" id="zona">{zone}</div>
      </section>

      {/* Otros formatos del mismo producto en la cadena */}
      {formatRows.length > 0 && (
        <section className="pf-section" id="formatos" aria-labelledby="formatos-title">
          <div className="pf-head">
            <p className="pf-kicker">{T.bFormats}</p>
            <h2 className="pf-h2" id="formatos-title">{T.formatsTitle(sName)}</h2>
            <p className="pf-lead">{T.formatsLead(word)}</p>
          </div>
          <ol className="pf-rank">
            {formatRows.map((r, i) => {
              const pct = Math.round((r.ppu / d.ppu - 1) * 100);
              const size = r.self ? size$(d) : formatSize(r);
              return (
                <li key={r.self ? 'self' : r.id} className={`pf-row${i === 0 ? ' is-best' : ''}${r.self ? ' is-self' : ''}`}>
                  <span className="pf-row-pos">{i + 1}</span>
                  {r.image
                    ? <img className="pf-row-logo pf-row-thumb" src={r.image} alt="" width="28" height="28" loading="lazy" />
                    : <span className="pf-row-logo" aria-hidden="true" />}
                  <div className="pf-row-info">
                    <p className="pf-row-top">
                      <span className="pf-row-store">{size}</span>
                      {r.self && <span className="pf-chip pf-chip-ink">{T.thisOne}</span>}
                      {i === 0 && <span className="pf-chip pf-chip-hi">{T.cheapest}</span>}
                    </p>
                    {r.self
                      ? <span className="pf-row-name">{name}</span>
                      : <a className="pf-row-name" href={productPath(r.store, r.id, lang)}>{r.label}</a>}
                    {r.format && !/\d/.test(r.format) && <span className="pf-row-format">{r.format}</span>}
                  </div>
                  <div className="pf-row-price">
                    <strong>{ppuOf(r)}</strong>
                    <span>{euro(r.price)}</span>
                    {!r.self && pct !== 0 && <em className={pct < 0 ? 'is-down' : ''}>{pct < 0 ? T.perUnitLess(-pct, word) : T.perUnitMore(pct, word)}</em>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Precio */}
      {!history && <section className="pf-section" id="precio" aria-labelledby="precio-title">
        <div className="pf-head">
          <p className="pf-kicker">{T.bPrice}</p>
          <h2 className="pf-h2" id="precio-title">{T.priceTitle(sName)}</h2>
        </div>
        <div data-zone="stats"><PriceStats page={page} updated={updated} changeKnown={changeKnown} lang={lang} /></div>
        {priceLinks}
      </section>}

      {/* Nutrición e ingredientes */}
      {hasNutrition && (
        <section className="pf-section" id="nutricion" aria-labelledby="nutricion-title">
          <div className="pf-head">
            <p className="pf-kicker">{T.bNutrition}</p>
            <h2 className="pf-h2" id="nutricion-title">{T.nutritionTitle}</h2>
          </div>
          {adNutrition}
          <div className="pf-nutri">
            {d.info.nutrition && (
              <div className="pf-nutri-table">
                <h3>{T.nutritionInfo}</h3>
                {nutrition ? (
                  <>
                    {nutrition.head && <p className="pf-small">{nutrition.head}</p>}
                    <table>
                      <thead className="cmp-sr"><tr><th scope="col">{T.nutrient}</th><th scope="col">{T.amount}</th></tr></thead>
                      <tbody>
                        {nutrition.rows.map((r, i) => (
                          <tr key={i} className={i > 0 && /de las cuales|de los cuales|de les quals|dels quals|saturad|az[uú]car|sucres/i.test(r.name) ? 'is-sub' : ''}>
                            <th scope="row">{r.name}</th>
                            <td>{r.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                ) : <p className="pf-text">{d.info.nutrition}</p>}
                {d.info.nutritionSource === 'openfoodfacts' && <p className="pf-small">{T.offTableNote}</p>}
              </div>
            )}
            <div className="pf-nutri-text">
              {nutriScore && <p className={`pf-ns pf-ns-lg is-${nutriScore.toLowerCase()}`}>Nutri-Score <strong>{nutriScore}</strong></p>}
              {d.info.ingredients && <><h3>{T.ingredients}</h3><p className="pf-text">{d.info.ingredients}</p></>}
              {d.info.allergens && <><h3>{T.allergens}</h3><p className="pf-text">{d.info.allergens}</p></>}
              {d.glutenFree && <><h3>{T.glutenFree}</h3><p className="pf-text">{T.glutenFreeText(sName)}</p></>}
              <p className="pf-small">{T.labelNote(sName)}</p>
            </div>
          </div>
          {d.nutritionIndex && (
            <div className="pf-fi"><LangProvider lang={lang}><FoodIndexCard info={d.nutritionIndex} /></LangProvider></div>
          )}
        </section>
      )}

      {/* Ficha del producto */}
      <section className="pf-section" id="ficha" aria-labelledby="ficha-title">
        <div className="pf-head">
          <p className="pf-kicker">{T.factsKicker}</p>
          <h2 className="pf-h2" id="ficha-title">{T.factsTitle}</h2>
          {d.info.description && <p className="pf-lead">{d.info.description}</p>}
        </div>
        <dl className="pf-facts">
          {facts.map(([k, value]) => <div key={k}><dt>{k}</dt><dd>{value}</dd></div>)}
        </dl>
        {d.info.usage && (
          <div className="pf-usage">
            <h3>{T.usageTitle}</h3>
            <p className="pf-text">{d.info.usage}</p>
          </div>
        )}
      </section>

      {/* Preguntas frecuentes */}
      {faqs.length > 0 && (
        <section className="pf-faq-wrap" id="preguntas" aria-labelledby="preguntas-title">
          <div>
            <p className="pf-kicker">{T.faqKicker}</p>
            <h2 className="pf-h2 pf-h2-big" id="preguntas-title">{T.faqTitle}</h2>
          </div>
          <div className="pf-faq" data-zone="faq">
            <Faqs page={page} name={name} updated={updated} local={local} lang={lang} />
          </div>
        </section>
      )}

      {/* Relacionados */}
      {related.length > 0 && (
        <section className="pf-section" aria-labelledby="rel-title">
          <div className="pf-head">
            <p className="pf-kicker">{T.relKicker}</p>
            <h2 className="pf-h2" id="rel-title">{category ? T.relMore(category.name) : T.relTitle}</h2>
          </div>
          <div className="pf-grid">
            {related.map((r) => (
              <article key={`${r.store}:${r.id}`} className="pf-card">
                <div className="pf-card-media">
                  {r.image ? <img src={r.image} alt="" width="120" height="120" loading="lazy" /> : <span className="pf-noimg" aria-hidden="true" />}
                  <span className="pf-card-reveal">{T.relCompare} <span aria-hidden="true">→</span></span>
                </div>
                <div className="pf-card-body">
                  <p className="pf-card-meta">
                    <span className="pf-meta-hi">{storeName(r.store)}</span>
                    <span>{r.kind ? (r.alternatives ? T.relAlt(r.alternatives) : T.relFull) : T.relStores(r.stores)}</span>
                  </p>
                  <h3 className="pf-card-title"><a className="pf-card-link" href={productPath(r.store, r.id, lang)}>{r.label}</a></h3>
                  <p className="pf-card-price" data-price={r.kind && r.store === store ? r.id : undefined}>
                    {r.kind ? <CardPrice product={r} /> : T.relFrom(euro(r.low))}
                  </p>
                </div>
              </article>
            ))}
          </div>
          <p className="pf-links">
            {category && <a className="pf-btn" href={category.url}>{T.allIn(category.name, sName)}</a>}
            <a className="pf-btn" href={T.allProductsHref}>{T.allProducts}</a>
          </p>
        </section>
      )}

      <aside className="pf-cta">
        <div>
          <p className="pf-kicker">{T.ctaKicker}</p>
          <p className="pf-cta-title">{T.ctaTitle}</p>
        </div>
        <div className="pf-cta-actions">
          <a className="pf-cta-btn" href="https://apps.apple.com/es/app/id6777720373">App Store <span aria-hidden="true">↗</span></a>
          <a className="pf-cta-btn pf-cta-btn-ghost" href="https://play.google.com/store/apps/details?id=com.quefalta.app&pcampaignid=web_share&pli=1">Google Play <span aria-hidden="true">↗</span></a>
        </div>
      </aside>

      <p className="pf-disclaimer">
        {T.disclaimer(date)} <a href={T.howDataHref}>{T.howData}</a> · <a href="mailto:contacto@quefalta.es">{T.reportError}</a>.
      </p>
    </div>
  );
}

/** Marca el bloque de la sección a la vista (aria-current). Devuelve la función para dejar de vigilar. */
export function watchBlocks(root = document) {
  const links = [...root.querySelectorAll('.pf-block')];
  const sections = links.map((a) => document.getElementById(a.dataset.block)).filter(Boolean);
  if (!sections.length || !('IntersectionObserver' in window)) return () => {};
  const visible = new Map();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) visible.set(e.target.id, e.isIntersecting);
    const current = sections.find((s) => visible.get(s.id));
    for (const a of links) {
      if (a.dataset.block === current?.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  }, { rootMargin: '-35% 0px -55% 0px' });
  for (const s of sections) io.observe(s);
  return () => io.disconnect();
}
