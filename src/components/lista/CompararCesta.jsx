import { useEffect, useState } from 'react';
import { STORE_BY_KEY } from '../../data/comparadorZonas.js';
import { productLink } from '../../lib/productoApi.js';
import { LISTA_EVENT, listaUid, readLista } from '../../lib/listaCompra.js';
import { listaLabel, listaStores } from '../../lib/listaCadenas.js';
import { readCp } from '../comparador/PostalModal.jsx';
import CestaCarrefour from './CestaCarrefour.jsx';
import { compararCestaPath } from './compararCestaPath.js';
import { operates, storeBasket, usePrices } from './listaPrecios.js';

// /comparar-cesta/?super=<cadena>: la lista de la compra de este navegador
// frente a lo que costaría en otra cadena, producto a producto. Se llega desde
// los bloques «Tu compra en otros supermercados» del panel de la lista. Los
// precios son los del panel (misma caché, listaPrecios.js).

const TEXTS = {
  es: {
    kicker: 'Comparar cesta', title: (s) => `Tu cesta en ${s}`,
    lead: 'Cada producto de tu lista frente al más parecido que vende esta cadena, con la misma cantidad.',
    pick: 'Comparar con', yours: 'Tu cesta', inStore: (s) => `En ${s}`, diff: 'Diferencia',
    of: (a, b) => `${a} de ${b} productos encontrados`, count: (n) => `${n} ${n === 1 ? 'producto' : 'productos'}`,
    save: (x, s) => `Ahorras ${x} comprando en ${s}`, more: (x, s) => `En ${s} pagarías ${x} más`, same: (s) => `Mismo precio en ${s}`,
    onlyFound: 'Solo cuentan los productos que tienen equivalente.', waiting: 'Buscando precios…',
    product: 'Tu producto', equal: 'Igual', equivalent: (s) => `En ${s}`, missing: 'Sin producto parecido', gone: 'Ya no está a la venta',
    noPrice: 'Sin precio ahora mismo', sameEan: 'Mismo producto', own: 'Ya es de esta cadena', approx: 'aprox.',
    units: (n) => `${n} ud.`, packs: (n) => `${n} envases`, outZone: (s) => `${s} no tiene tiendas en tu zona: precios de referencia.`,
    note: (cp) => `Precio orientativo con el producto más parecido de cada cadena${cp ? `, para el código postal ${cp}` : ''}. Puede variar en tienda.`,
    empty: 'Tu lista está vacía', emptyText: 'Añade productos desde su ficha con «Añadir a la lista» y vuelve aquí para comparar tu cesta.',
    search: 'Buscar productos', searchHref: '/buscar/',
  },
  ca: {
    kicker: 'Comparar cistella', title: (s) => `La teva cistella a ${s}`,
    lead: 'Cada producte de la teva llista davant del més semblant que ven aquesta cadena, amb la mateixa quantitat.',
    pick: 'Comparar amb', yours: 'La teva cistella', inStore: (s) => `A ${s}`, diff: 'Diferència',
    of: (a, b) => `${a} de ${b} productes trobats`, count: (n) => `${n} ${n === 1 ? 'producte' : 'productes'}`,
    save: (x, s) => `T'estalvies ${x} comprant a ${s}`, more: (x, s) => `A ${s} pagaries ${x} més`, same: (s) => `Mateix preu a ${s}`,
    onlyFound: 'Només compten els productes que tenen equivalent.', waiting: 'Buscant preus…',
    product: 'El teu producte', equal: 'Igual', equivalent: (s) => `A ${s}`, missing: 'Sense producte semblant', gone: 'Ja no és a la venda',
    noPrice: 'Sense preu ara mateix', sameEan: 'Mateix producte', own: 'Ja és d’aquesta cadena', approx: 'aprox.',
    units: (n) => `${n} u.`, packs: (n) => `${n} envasos`, outZone: (s) => `${s} no té botigues a la teva zona: preus de referència.`,
    note: (cp) => `Preu orientatiu amb el producte més semblant de cada cadena${cp ? `, per al codi postal ${cp}` : ''}. Pot variar a la botiga.`,
    empty: 'La teva llista és buida', emptyText: 'Afegeix productes des de la seva fitxa amb «Afegir a la llista» i torna aquí per comparar la cistella.',
    search: 'Cercar productes', searchHref: '/ca/cercar/',
  },
};

const euro = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const fmt = (n) => euro.format(n);
const signed = (n) => `${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}`;
const storeName = listaLabel;

const urlStore = () => {
  const s = new URLSearchParams(location.search).get('super');
  return STORE_BY_KEY[s] ? s : null;
};

function Thumb({ src }) {
  return <span className="cc-thumb">{src && <img src={src} alt="" width="48" height="48" loading="lazy" />}</span>;
}

function Side({ label, name, href, meta, price, approx, t, children }) {
  return (
    <div className="cc-side">
      <span className="cc-side-label">{label}</span>
      {children ?? (
        <div className="cc-prod">
          <div className="cc-prod-text">
            {href ? <a className="cc-name" href={href}>{name}</a> : <span className="cc-name">{name}</span>}
            {meta && <span className="cc-meta">{meta}</span>}
          </div>
          {price != null && <strong className="cc-price">{approx && <small>{t.approx} </small>}{fmt(price)}</strong>}
        </div>
      )}
    </div>
  );
}

function Row({ item, entry, target, t, lang }) {
  const own = entry?.own;
  const name = own?.name || item.name;
  const href = item.url || productLink(item.store, item.id, lang);
  const qty = item.qty > 1 ? t.units(item.qty) : null;
  const mine = own ? own.price * item.qty : null;

  const isOwn = item.store === target;
  const m = !own ? null : isOwn ? { ...own, cost: own.price, packs: 1, href } : entry.matches[target]
    && { ...entry.matches[target], href: productLink(target, entry.matches[target].id, lang) };
  const theirs = m ? m.cost * item.qty : null;
  const d = m && mine != null ? theirs - mine : null;

  let right;
  if (!entry) right = <span className="cc-wait" aria-label={t.waiting} />;
  else if (!own) right = <p className="cc-none">{entry.failed ? t.noPrice : t.gone}</p>;
  else if (!m) right = <p className="cc-none">{target in entry.matches ? t.missing : t.noPrice}</p>;

  return (
    <li className="cc-row">
      <Thumb src={own?.image} />
      <Side label={t.product} name={name} href={href} t={t} price={mine}
        meta={[STORE_BY_KEY[item.store]?.name, own?.format, qty].filter(Boolean).join(' · ')} />
      <Thumb src={m?.image} />
      <Side label={t.equivalent(storeName(target))} t={t} name={m?.name} href={m?.href} price={theirs} approx={m?.approx}
        meta={m && [m.format, qty, m.packs > 1 && t.packs(m.packs * item.qty), isOwn ? t.own : m.same && t.sameEan].filter(Boolean).join(' · ')}>
        {right}
      </Side>
      <span className={`cc-delta${d == null ? ' is-empty' : d < -0.005 ? ' is-down' : d > 0.005 ? ' is-up' : ''}`}>
        <span className="cc-side-label">{t.diff}</span>
        {d == null ? '—' : Math.abs(d) < 0.005 ? t.equal : signed(d)}
      </span>
    </li>
  );
}

export default function CompararCesta({ lang = 'es' }) {
  const t = TEXTS[lang] ?? TEXTS.es;
  const [items, setItems] = useState(readLista);
  const [cp, setCp] = useState(readCp);
  const [picked, setPicked] = useState(urlStore);

  useEffect(() => {
    const onList = () => setItems(readLista());
    const onCp = () => setCp(readCp());
    const onPop = () => setPicked(urlStore());
    window.addEventListener(LISTA_EVENT, onList);
    window.addEventListener('qf-cp', onCp);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener(LISTA_EVENT, onList);
      window.removeEventListener('qf-cp', onCp);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  const entryOf = usePrices(items, cp, lang);
  const rows = items.map((item) => ({ item, entry: entryOf(listaUid(item)) }));
  const live = rows.filter(({ entry }) => entry?.own !== null);
  // Las cadenas con las que tiene sentido comparar: no la única de toda la lista.
  const options = listaStores(cp).filter((s) => live.some(({ item }) => item.store !== s.key));
  const target = (picked && options.some((s) => s.key === picked) ? picked : options[0]?.key) ?? listaStores(cp)[1].key;
  const label = storeName(target);

  useEffect(() => {
    document.title = `${items.length ? t.title(label) : t.empty} | QuéFalta`;
  }, [label, items.length > 0]);

  const choose = (key) => {
    setPicked(key);
    history.replaceState(null, '', compararCestaPath(key, lang));
  };

  if (!items.length) {
    return (
      <section className="cc cc-empty">
        <p className="cc-kicker">{t.kicker}</p>
        <h1 className="cc-title">{t.empty}</h1>
        <p className="cc-lead">{t.emptyText}</p>
        <a className="cc-btn" href={t.searchHref}>{t.search}</a>
      </section>
    );
  }

  const total = rows.reduce((sum, { item, entry }) => sum + (entry?.own ? entry.own.price * item.qty : 0), 0);
  const b = storeBasket(target, live);
  const same = Math.abs(b.diff) < 0.005;
  const from = [...new Set(items.map((i) => STORE_BY_KEY[i.store]?.name).filter(Boolean))].join(', ');

  return (
    <section className="cc">
      <header className="cc-head">
        <p className="cc-kicker">{t.kicker}</p>
        <h1 className="cc-title">{t.title(label)}</h1>
        <p className="cc-lead">{t.lead}</p>
      </header>

      <nav className="cc-pick" aria-label={t.pick}>
        <span className="cc-pick-label">{t.pick}</span>
        <ul>
          {options.map((s) => (
            <li key={s.key}>
              <a href={compararCestaPath(s.key, lang)} aria-current={s.key === target ? 'page' : undefined}
                onClick={(e) => { e.preventDefault(); choose(s.key); }}>
                <img src={STORE_BY_KEY[s.key].logo} alt="" width="22" height="22" />{s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="cc-summary" aria-live="polite">
        <div className="cc-card">
          <span className="cc-card-label">{t.yours}</span>
          <strong className="cc-card-total">{total > 0 ? fmt(total) : <span className="cc-wait" />}</strong>
          <span className="cc-card-meta">{t.count(items.length)}{from && ` · ${from}`}</span>
        </div>
        <div className="cc-card is-target">
          <span className="cc-card-label">{t.inStore(label)}</span>
          <strong className="cc-card-total">{b.found > 0 ? fmt(b.total) : <span className="cc-wait" />}</strong>
          <span className="cc-card-meta">{t.of(b.found, live.length)}</span>
        </div>
        <div className={`cc-verdict${!b.pending && !same ? (b.diff < 0 ? ' is-down' : ' is-up') : ''}`}>
          {b.pending || !b.found
            ? <strong>{t.waiting}</strong>
            : <strong>{same ? t.same(label) : b.diff < 0 ? t.save(fmt(-b.diff), label) : t.more(fmt(b.diff), label)}</strong>}
          {b.found > 0 && b.found < live.length && <span>{t.onlyFound}</span>}
        </div>
      </div>

      {!operates(target, cp) && <p className="cc-warn">{t.outZone(label)}</p>}

      <CestaCarrefour rows={rows} cp={cp} lang={lang} />

      <ul className="cc-rows">
        <li className="cc-rows-head" aria-hidden="true">
          <span>{t.product}</span><span>{t.equivalent(label)}</span><span>{t.diff}</span>
        </li>
        {rows.map(({ item, entry }) => <Row key={listaUid(item)} item={item} entry={entry} target={target} t={t} lang={lang} />)}
      </ul>

      <p className="cc-note">{t.note(cp)}</p>
    </section>
  );
}
