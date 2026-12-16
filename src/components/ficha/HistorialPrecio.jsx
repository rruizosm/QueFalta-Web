import { CONSUM_REFERENCE_ZONE, STORE_BY_KEY } from '../../data/comparadorZonas.js';
import { usableHistory } from '../../lib/historicoPrecios.js';
import { productPath } from '../../lib/productoApi.js';
import { referenceRegion, storeName } from '../../lib/fichaProducto.js';
import { euro } from '../../lib/preciosFormato.js';

// Historial de precio de la ficha (09-12-2026), en castellano y catalán.
// `page.history`: { zone, h, checks, others, summary } (lib/historicoPrecios.js).
// HTML y SVG estáticos, sin JavaScript. El trazo es un SVG que se estira con la
// caja y los textos son HTML colocados en %, para que no encojan en el móvil.
// Solo se afirma lo observado en cada control: nada de precios estimados.

const DAY = 86400000;
const time = (d) => Date.parse(`${d}T12:00:00Z`);
const isoOf = (t) => new Date(t).toISOString().slice(0, 10);
const num = (n) => n.toLocaleString('es-ES', { useGrouping: 'always' });
const pctOf = (from, to) => Math.max(1, Math.round(Math.abs(to / from - 1) * 100));
const signed = (n) => `${n < 0 ? '−' : '+'}${euro(Math.abs(n))}`;
// Zona de referencia de cada cadena (la de REFERENCE_CP) en el histórico.
const REFERENCE_ZONE = { mercadona: 'mad1', carrefour: 'madrid', consum: CONSUM_REFERENCE_ZONE };

/* ───────────────────────────── Textos ───────────────────────────── */

const formats = (locale) => {
  const f = (opts) => {
    const dtf = new Intl.DateTimeFormat(locale, { ...opts, timeZone: 'UTC' });
    return (d) => dtf.format(time(d));
  };
  return {
    long: f({ day: 'numeric', month: 'long', year: 'numeric' }),
    dayMonth: f({ day: 'numeric', month: 'long' }),
    short: f({ day: 'numeric', month: 'short' }),
  };
};
// «el 2 de desembre», pero «l’1» y «l’11».
const caEl = (s) => (/^11?\b/.test(s) ? `l’${s}` : `el ${s}`);
const caDes = (s) => (/^11?\b/.test(s) ? `des de l’${s}` : `des del ${s}`);

const TEXTOS = {
  es: {
    ...formats('es-ES'),
    flatTag: 'Sin cambios', flatDetail: (d) => `Mismo precio desde el ${d}`,
    sameTag: 'Mismo precio', sameDetail: (d, n) => `Cuesta lo mismo que el ${d}, tras ${n} cambios`,
    moved: (down, p) => `${down ? 'Baja' : 'Sube'} un ${p} %`,
    movedDetail: (a, b, d) => `De ${a} a ${b} desde el ${d}`,
    see: 'Ver historial',
    chart: (name, list, last) => `Precio de ${name}: ${list.map(([p, d]) => `${p} el ${d}`).join('; ')}. Último control: ${last}.`,
    checked: 'Precio comprobado', known: 'Último precio conocido', next: (d) => `Próximo control previsto: ${d}`,
    othersTitle: '¿Ha cambiado también en otras cadenas?',
    onlyHere: (store, down, n) => `Solo ${store} lo ha ${down ? 'bajado' : 'subido'}. ${n === 1 ? 'En la otra cadena con historial de este producto' : `En las otras ${n} cadenas con historial de este producto`}, el precio no se ha movido.`,
    sameEan: (n) => `El mismo producto, con el mismo código de barras, en ${n} cadenas.`,
    cols: ['Supermercado', 'Primer precio', 'Último precio', 'Cambio'], equal: 'Igual',
    kicker: 'Historial de precio', at: (store) => ` en ${store}`,
    flatLead: (p, d) => `Cuesta ${p} en todos los controles que hemos hecho desde el ${d}.`,
    last: 'Último precio', lastOn: (d) => `Comprobado el ${d}`,
    changes: 'Cambios', changesSince: (d) => `Desde el ${d}`,
    low: 'Más bajo', high: 'Más alto', isNow: 'Es el precio de ahora', seen: (d) => `Visto el ${d}`,
    log: 'Cada precio, con su fecha', to: (down, p) => `${down ? 'Baja' : 'Sube'} a ${p}`, before: (p) => `Antes, ${p}`,
    noChange: 'Sin cambios', first: 'Primer precio del historial', more: (n) => (n === 1 ? 'Y un cambio anterior.' : `Y ${n} cambios anteriores.`),
    context: (pct, only, store, n, up, down) => <>{only ? 'Para situarlo: solo el ' : 'Para situarlo: el '}<strong>{pct} %</strong> de los productos de {store} cambió de precio en la semana del último control. De los {n} que cambiaron, {down} bajaron y {up} subieron.</>,
    trustKicker: 'Datos propios de QuéFalta', trustTitle: 'Precios comprobados, no estimados',
    trustCount: (n, s) => `Seguimos ${n} productos de ${s} cadenas.`,
    trust: (store, region) => [
      ['De la fuente', `Cada precio sale de la tienda online de ${store}, con la fecha en que lo vimos.`],
      ['Control habitual', `Revisamos el catálogo de ${store}, normalmente cada semana, y anotamos lo que sube, baja o desaparece.`],
      ['Siempre la misma zona', region ? `Es el precio de referencia en la ${region}, para que un cambio sea un cambio de verdad. En tu zona puede ser otro.` : 'Comparamos siempre el precio de una misma zona, para que un cambio sea un cambio de verdad. En la tuya puede ser otro.'],
    ],
    block: 'Historial',
  },
  ca: {
    ...formats('ca-ES'),
    flatTag: 'Sense canvis', flatDetail: (d) => `El mateix preu ${caDes(d)}`,
    sameTag: 'El mateix preu', sameDetail: (d, n) => `Costa el mateix que ${caEl(d)}, després de ${n} canvis`,
    moved: (down, p) => `${down ? 'Baixa' : 'Puja'} un ${p} %`,
    movedDetail: (a, b, d) => `De ${a} a ${b} ${caDes(d)}`,
    see: 'Veure l’historial',
    chart: (name, list, last) => `Preu de ${name}: ${list.map(([p, d]) => `${p} ${caEl(d)}`).join('; ')}. Últim control: ${last}.`,
    checked: 'Preu comprovat', known: 'Últim preu conegut', next: (d) => `Pròxim control previst: ${d}`,
    othersTitle: 'Ha canviat també en altres cadenes?',
    onlyHere: (store, down, n) => `Només ${store} l’ha ${down ? 'abaixat' : 'apujat'}. ${n === 1 ? 'A l’altra cadena amb historial d’aquest producte' : `A les altres ${n} cadenes amb historial d’aquest producte`}, el preu no s’ha mogut.`,
    sameEan: (n) => `El mateix producte, amb el mateix codi de barres, en ${n} cadenes.`,
    cols: ['Supermercat', 'Primer preu', 'Últim preu', 'Canvi'], equal: 'Igual',
    kicker: 'Historial de preu', at: (store) => ` a ${store}`,
    flatLead: (p, d) => `Costa ${p} en tots els controls que hem fet ${caDes(d)}.`,
    last: 'Últim preu', lastOn: (d) => `Comprovat ${caEl(d)}`,
    changes: 'Canvis', changesSince: (d) => caDes(d).replace(/^d/, 'D'),
    low: 'Més baix', high: 'Més alt', isNow: 'És el preu d’ara', seen: (d) => `Vist ${caEl(d)}`,
    log: 'Cada preu, amb la seva data', to: (down, p) => `${down ? 'Baixa' : 'Puja'} a ${p}`, before: (p) => `Abans, ${p}`,
    noChange: 'Sense canvis', first: 'Primer preu de l’historial', more: (n) => (n === 1 ? 'I un canvi anterior.' : `I ${n} canvis anteriors.`),
    context: (pct, only, store, n, up, down) => <>{only ? 'Per situar-ho: només el ' : 'Per situar-ho: el '}<strong>{pct} %</strong> dels productes de {store} va canviar de preu la setmana de l’últim control. Dels {n} que van canviar, {down} van baixar i {up} van pujar.</>,
    trustKicker: 'Dades pròpies de QuéFalta', trustTitle: 'Preus comprovats, no estimats',
    trustCount: (n, s) => `Seguim ${n} productes de ${s} cadenes.`,
    trust: (store, region) => [
      ['De la font', `Cada preu surt de la botiga en línia de ${store}, amb la data en què el vam veure.`],
      ['Control habitual', `Revisem el catàleg de ${store}, normalment cada setmana, i anotem el que puja, baixa o desapareix.`],
      ['Sempre la mateixa zona', region ? `És el preu de referència a la ${region}, perquè un canvi sigui un canvi de debò. A la teva zona pot ser un altre.` : 'Comparem sempre el preu d’una mateixa zona, perquè un canvi sigui un canvi de debò. A la teva pot ser un altre.'],
    ],
    block: 'Historial',
  },
};
const textosDe = (lang) => TEXTOS[lang] ?? TEXTOS.es;

/* ───────────────────────────── Datos ───────────────────────────── */

/** Historial listo para pintar, o null si no lo hay o no cuadra con el precio de la ficha. */
export function priceHistory(page) {
  const raw = page.history;
  if (!usableHistory(raw, page.detail.price)) return null;
  const { h, checks } = raw;
  const first = h[0];
  const last = h.at(-1);
  const prices = h.map(([, p]) => p);
  return {
    ...raw,
    others: raw.others ?? [],
    first,
    last,
    min: Math.min(...prices),
    max: Math.max(...prices),
    changes: h.slice(1).map(([date, price], i) => ({ date, was: h[i][1], price })),
    since: first[0],
    lastCheck: checks.at(-1),
    total: last[1] - first[1],
  };
}

function headline(H, lang) {
  const L = textosDe(lang);
  const { first, last, total, changes } = H;
  const since = L.dayMonth(first[0]);
  if (!changes.length) return { icon: '=', text: L.flatTag, detail: L.flatDetail(since) };
  if (Math.abs(total) < 0.005) return { icon: '=', text: L.sameTag, detail: L.sameDetail(since, changes.length) };
  const down = total < 0;
  return { icon: down ? '↓' : '↑', down, text: L.moved(down, pctOf(first[1], last[1])), detail: L.movedDetail(euro(first[1]), euro(last[1]), since) };
}

/** Bloque de navegación de la ficha: rótulo y resumen. */
export const historyBlock = (history, lang) => ({ label: textosDe(lang).block, sub: headline(history, lang).text });

/* ───────────────────────────── Piezas ───────────────────────────── */

/** Aviso de la cabecera de la ficha: baja al historial. */
export function HistoryTag({ history, lang = 'es' }) {
  const t = headline(history, lang);
  return (
    <a className={`ph-tag${t.down ? ' is-down' : ''}`} href="#precio">
      <span className="ph-tag-icon" aria-hidden="true">{t.icon}</span>
      <span className="ph-tag-text"><strong>{t.text}</strong><span>{t.detail}</span></span>
      <span className="ph-tag-cta">{textosDe(lang).see}</span>
    </a>
  );
}

// Con mucho historial no caben todos los puntos ni todas las cifras.
const MAX_DOTS = 12;
const MAX_VALUES = 4;
const r1 = (n) => Math.round(n * 10) / 10;

function Chart({ H, name, updated, L }) {
  const start = time(H.since);
  const next = isoOf(time(H.lastCheck) + 7 * DAY);
  const end = Math.max(time(next), time(updated));
  const x = (d) => r1(((time(d) - start) / (end - start)) * 100);
  const y = (p) => (H.max === H.min ? 50 : r1(74 - ((p - H.min) / (H.max - H.min)) * 46));
  const now = updated > H.lastCheck ? updated : H.lastCheck;
  const gap = x(now) > x(H.lastCheck);

  // Línea en escalera hasta el último control; desde ahí, discontinua hasta hoy.
  let line = `M0 ${y(H.first[1])}`;
  for (const [date, price] of H.h.slice(1)) line += `H${x(date)}V${y(price)}`;
  line += `H${x(H.lastCheck)}`;
  const priceAt = (date) => H.h.filter(([d]) => d <= date).at(-1)[1];
  const dots = H.checks.length <= MAX_DOTS ? H.checks : [...new Set([...H.h.slice(-MAX_DOTS).map(([d]) => d), H.lastCheck])];
  const lastIndex = H.h.length - 1;
  const shown = new Set([0, lastIndex]);
  if (H.h.length <= MAX_VALUES) H.h.forEach((_, i) => shown.add(i));
  else {
    // El mínimo y el máximo, si no quedan pegados a otra cifra.
    for (const p of [H.min, H.max]) {
      const i = H.h.findIndex(([, v]) => v === p);
      if ([...shown].every((j) => Math.abs(x(H.h[i][0]) - x(H.h[j][0])) > 14)) shown.add(i);
    }
  }
  const ticks = H.checks.length <= 4 ? H.checks : [H.since, H.lastCheck];

  return (
    <figure className="ph-chart">
      <div className="ph-plot" role="img" aria-label={L.chart(name, H.h.slice(-MAX_DOTS).map(([d, p]) => [euro(p), L.long(d)]), L.long(H.lastCheck))}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="ph-area" d={`${line}V100H0Z`} />
          <path className="ph-line" d={line} />
          {gap && <path className="ph-line ph-line-now" d={`M${x(H.lastCheck)} ${y(H.last[1])}H${x(now)}`} />}
        </svg>
        {dots.map((d) => (
          <span key={d} className="ph-dot" style={{ left: `${x(d)}%`, top: `${y(priceAt(d))}%` }} title={`${L.long(d)}: ${euro(priceAt(d))}`} />
        ))}
        {H.h.map(([d, p], i) => shown.has(i) && (
          <span key={d} className={`ph-value${i === lastIndex ? ' is-now' : ''}${i > 0 && p < H.h[i - 1][1] ? ' is-below' : ''}${x(d) > 70 ? ' is-right' : ''}`} style={{ left: `${x(d)}%`, top: `${y(p)}%` }}>{euro(p)}</span>
        ))}
      </div>
      <div className="ph-axis" aria-hidden="true">
        {ticks.map((d, i) => x(d) < 86 && (i === 0 || x(d) > 12) && <span key={d} className={i === 0 ? 'is-start' : ''} style={{ left: `${x(d)}%` }}>{L.short(d)}</span>)}
        <span className="is-end" style={{ left: '100%' }}>{L.short(isoOf(end))}</span>
      </div>
      <figcaption>
        <span className="ph-key ph-key-dot">{L.checked}</span>
        {gap && <span className="ph-key ph-key-now">{L.known}</span>}
        {next >= updated && <span className="ph-key">{L.next(L.short(next))}</span>}
      </figcaption>
    </figure>
  );
}

/** El mismo producto (EAN) en otras cadenas: quién ha cambiado el precio y quién no. */
function Others({ H, page, lang, L }) {
  const rows = [{ store: page.store, self: true, from: H.first[1], now: H.last[1] }, ...H.others].sort((a, b) => a.now - b.now);
  const onlyHere = Math.abs(H.total) > 0.004 && H.others.every((r) => !r.changed);
  return (
    <div className="ph-others">
      <h3>{L.othersTitle}</h3>
      <p className="pf-text">{onlyHere ? L.onlyHere(storeName(page.store), H.total < 0, H.others.length) : L.sameEan(rows.length)}</p>
      <div className="ph-scroll">
        <table>
          <thead><tr>{L.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => {
              const diff = r.now - r.from;
              const flat = Math.abs(diff) < 0.005;
              return (
                <tr key={r.store} className={r.self ? 'is-self' : undefined}>
                  <th scope="row">
                    <img src={STORE_BY_KEY[r.store].logo} alt="" width="22" height="22" loading="lazy" />
                    {r.self ? storeName(r.store) : <a href={productPath(r.store, r.id, lang)}>{storeName(r.store)}</a>}
                  </th>
                  <td>{euro(r.from)}</td>
                  <td><strong>{euro(r.now)}</strong></td>
                  <td className={diff < -0.004 ? 'is-down' : undefined}>{flat ? L.equal : `${diff < 0 ? '↓' : '↑'} ${pctOf(r.from, r.now)} %`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const MAX_LOG = 8;

export default function HistorialPrecio({ history: H, page, name, updated, links, ad = null, lang = 'es' }) {
  const L = textosDe(lang);
  const sName = storeName(page.store);
  const region = REFERENCE_ZONE[page.store] === H.zone ? referenceRegion(page.store, lang) : null;
  const t = headline(H, lang);
  const flat = !H.changes.length;
  const { context, tracked } = H.summary ?? {};
  const changed = context ? context.up + context.down : 0;
  const share = changed ? (changed / context.products) * 100 : 0;
  const log = H.changes.slice(-MAX_LOG).reverse();
  const when = (price) => (H.last[1] === price ? L.isNow : L.seen(L.dayMonth(H.h.filter(([, p]) => p === price).at(-1)[0])));

  return (
    <section className="pf-section ph" id="precio" aria-labelledby="precio-title">
      <div className="pf-head">
        <p className="pf-kicker">{L.kicker}</p>
        <h2 className="pf-h2 pf-h2-big" id="precio-title">{flat ? L.sameTag : t.text}{L.at(sName)}</h2>
        <p className="pf-lead">
          {flat ? L.flatLead(euro(H.last[1]), L.long(H.since)) : `${t.detail}${Math.abs(H.total) > 0.004 ? ` (${signed(H.total)})` : ''}.`}
        </p>
      </div>

      {ad}

      <div className="ph-board">
        <Chart H={H} name={name} updated={updated} L={L} />
        <dl className="ph-stats">
          <div><dt>{L.last}</dt><dd>{euro(H.last[1])}</dd><p>{L.lastOn(L.dayMonth(H.lastCheck))}</p></div>
          {flat ? (
            <div><dt>{L.changes}</dt><dd>0</dd><p>{L.changesSince(L.dayMonth(H.since))}</p></div>
          ) : (
            <>
              <div><dt>{L.low}</dt><dd>{euro(H.min)}</dd><p>{when(H.min)}</p></div>
              <div><dt>{L.high}</dt><dd>{euro(H.max)}</dd><p>{when(H.max)}</p></div>
            </>
          )}
        </dl>
      </div>

      <div className={`ph-cols${H.others.length ? '' : ' is-single'}`}>
        {H.others.length > 0 && <Others H={H} page={page} lang={lang} L={L} />}
        <div className="ph-log">
          <h3>{L.log}</h3>
          <ol>
            {log.map((c) => (
              <li key={c.date}>
                <time dateTime={c.date}>{L.long(c.date)}</time>
                <span><strong>{L.to(c.price < c.was, euro(c.price))}</strong> {L.before(euro(c.was))}</span>
                <em className={c.price < c.was ? 'is-down' : undefined}>{signed(c.price - c.was)}</em>
              </li>
            ))}
            {flat && (
              <li><time dateTime={H.lastCheck}>{L.long(H.lastCheck)}</time><span><strong>{euro(H.last[1])}</strong> {L.noChange}</span></li>
            )}
            {H.changes.length > MAX_LOG && <li><span>{L.more(H.changes.length - MAX_LOG)}</span></li>}
            <li><time dateTime={H.since}>{L.long(H.since)}</time><span><strong>{euro(H.first[1])}</strong> {L.first}</span></li>
          </ol>
          {context && context.up > 1 && context.down > 1 && (
            <p className="ph-context">
              {L.context(share.toLocaleString('es-ES', { maximumFractionDigits: 1 }), share < 10, sName, num(changed), num(context.up), num(context.down))}
            </p>
          )}
        </div>
      </div>

      {/* Calidad del dato */}
      <div className="ph-trust">
        <div className="ph-trust-head">
          <p className="pf-kicker">{L.trustKicker}</p>
          <h3>{L.trustTitle}</h3>
          {tracked && <p>{L.trustCount(num(tracked.products), tracked.stores)}</p>}
        </div>
        <dl>{L.trust(sName, region).map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}</dl>
      </div>

      {links}
    </section>
  );
}
