import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { STORE_BY_KEY } from '../../data/comparadorZonas.js';
import { productLink } from '../../lib/productoApi.js';
import { LISTA_EVENT, LISTA_VACIA, clearLista, listaUid, readLista, setListaQty } from '../../lib/listaCompra.js';
import { listaStores } from '../../lib/listaCadenas.js';
import { readCp } from '../comparador/PostalModal.jsx';
import CestaCarrefour from './CestaCarrefour.jsx';
import { storeBasket, usePrices } from './listaPrecios.js';

// Panel de la lista de la compra: arriba los productos añadidos y debajo «Tu
// compra en otros supermercados», con lo que costaría en cada cadena el
// producto más parecido. Esos bloques son solo de lectura: no enlazan a nada.

const TEXTS = {
  es: {
    title: 'Tu lista', count: (n) => `${n} ${n === 1 ? 'producto' : 'productos'}`, close: 'Cerrar la lista', total: 'Total',
    more: (name) => `Añadir una unidad de ${name}`, less: (name) => `Quitar una unidad de ${name}`, remove: (name) => `Quitar ${name} de la lista`,
    others: 'Tu compra en otros supermercados', looking: 'Buscando precios…', of: (a, b) => `${a} de ${b} productos`,
    cheaper: (x) => `${x} menos`, pricier: (x) => `${x} más`, equal: 'Mismo precio',
    nothing: 'No hemos encontrado productos parecidos', failed: 'No hemos podido leer los precios',
    gone: 'Ya no está a la venta', noPrice: 'Sin precio ahora mismo', empty: 'Vaciar la lista',
    note: (cp) => `Precio orientativo con el producto más parecido de cada cadena${cp ? `, para el código postal ${cp}` : ''}.`,
  },
  ca: {
    title: 'La teva llista', count: (n) => `${n} ${n === 1 ? 'producte' : 'productes'}`, close: 'Tancar la llista', total: 'Total',
    more: (name) => `Afegir una unitat de ${name}`, less: (name) => `Treure una unitat de ${name}`, remove: (name) => `Treure ${name} de la llista`,
    others: 'La teva compra en altres supermercats', looking: 'Buscant preus…', of: (a, b) => `${a} de ${b} productes`,
    cheaper: (x) => `${x} menys`, pricier: (x) => `${x} més`, equal: 'Mateix preu',
    nothing: 'No hem trobat productes semblants', failed: 'No hem pogut llegir els preus',
    gone: 'Ja no és a la venda', noPrice: 'Sense preu ara mateix', empty: 'Buidar la llista',
    note: (cp) => `Preu orientatiu amb el producte més semblant de cada cadena${cp ? `, per al codi postal ${cp}` : ''}.`,
  },
};

const euro = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const fmt = (n) => euro.format(n);

/* ───────────────────────────── Piezas ───────────────────────────── */

const Svg = ({ d, size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICON = { minus: 'M5 12h14', plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6 6 18', bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13' };

function Item({ item, entry, t, lang }) {
  const uid = listaUid(item);
  const own = entry?.own;
  const name = own?.name || item.name || STORE_BY_KEY[item.store]?.name;
  return (
    <li className="ql-item">
      <div className="ql-thumb">{own?.image && <img src={own.image} alt="" width="40" height="40" loading="lazy" />}</div>
      <div className="ql-info">
        <a className="ql-name" href={item.url || productLink(item.store, item.id, lang)}>{name}</a>
        <span className="ql-meta">{STORE_BY_KEY[item.store]?.name}</span>
        <div className="ql-line">
          <div className="ql-qty">
            <button type="button" aria-label={item.qty > 1 ? t.less(name) : t.remove(name)} onClick={() => setListaQty(uid, item.qty - 1)}>
              <Svg d={item.qty > 1 ? ICON.minus : ICON.bin} size={13} />
            </button>
            <span>{item.qty}</span>
            <button type="button" aria-label={t.more(name)} onClick={() => setListaQty(uid, item.qty + 1)}><Svg d={ICON.plus} size={13} /></button>
          </div>
          {own && <strong className="ql-price">{fmt(own.price * item.qty)}</strong>}
          {!entry && <span className="ql-wait" aria-hidden="true" />}
        </div>
        {entry && !own && <span className="ql-meta">{entry.failed ? t.noPrice : t.gone}</span>}
      </div>
    </li>
  );
}

function StoreBlock({ store, rows, t }) {
  const b = storeBasket(store.key, rows);
  const { found, pending } = b;
  const same = Math.abs(b.diff) < 0.005;
  return (
    <li className="ql-store">
      <div className="ql-store-box">
        <span className="ql-store-top">
          <span className="ql-logo"><img src={STORE_BY_KEY[store.key].logo} alt="" width="22" height="22" loading="lazy" /></span>
          <span className="ql-store-name">{store.label}</span>
          {found > 0 && <strong className="ql-store-total">{fmt(b.total)}</strong>}
          {!found && pending && <span className="ql-wait" aria-hidden="true" />}
        </span>
        {found > 0 && !pending && (
          <span className={`ql-diff${!same && b.diff < 0 ? ' is-down' : ''}`}>
            {same ? t.equal : b.diff < 0 ? t.cheaper(fmt(-b.diff)) : t.pricier(fmt(b.diff))}
            {found < rows.length && <span> · {t.of(found, rows.length)}</span>}
          </span>
        )}
        {!pending && !found && <span className="ql-diff">{b.failed ? t.failed : t.nothing}</span>}
      </div>
    </li>
  );
}

function Panel({ lang, onClose }) {
  const t = TEXTS[lang] ?? TEXTS.es;
  const [items, setItems] = useState(readLista);
  const [cp, setCp] = useState(readCp);
  const body = useRef(null);
  const list = useRef(null);
  const first = items[0] ? listaUid(items[0]) : '';
  const size = useRef(items.length);

  useEffect(() => {
    const onList = () => setItems(readLista());
    const onCp = () => setCp(readCp());
    onList();
    window.addEventListener(LISTA_EVENT, onList);
    window.addEventListener('qf-cp', onCp);
    return () => { window.removeEventListener(LISTA_EVENT, onList); window.removeEventListener('qf-cp', onCp); };
  }, []);

  // Al añadir, lo nuevo (que va primero) queda a la vista.
  useEffect(() => {
    if (items.length >= size.current) { body.current?.scrollTo({ top: 0 }); list.current?.scrollTo({ top: 0 }); }
    size.current = items.length;
  }, [first, items.length]);

  // Se ven 3 productos; desde el cuarto, la lista se desplaza por dentro. El
  // alto sale de los propios productos (un nombre puede ocupar 1 o 2 líneas).
  useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return undefined;
    const fit = () => {
      const third = ul.children[2];
      ul.classList.toggle('is-scroll', ul.children.length > 3);
      ul.style.maxHeight = ul.children.length > 3 && third
        ? `${Math.ceil(third.getBoundingClientRect().bottom - ul.getBoundingClientRect().top + ul.scrollTop)}px`
        : '';
    };
    fit();
    // Cada producto cambia de alto al llegar su precio o su foto.
    const ro = new ResizeObserver(fit);
    ro.observe(ul);
    [...ul.children].forEach((li) => ro.observe(li));
    return () => ro.disconnect();
  });

  const entryOf = usePrices(items, cp, lang);
  const rows = items.map((item) => ({ item, entry: entryOf(listaUid(item)) }));
  const total = rows.reduce((sum, { item, entry }) => sum + (entry?.own ? entry.own.price * item.qty : 0), 0);
  // Si toda la lista es de una cadena, su bloque repetiría la lista.
  // Si ya no se vende nada de ella, no hay qué comparar.
  const live = rows.filter(({ entry }) => entry?.own !== null);
  const stores = listaStores(cp).filter((s) => live.some(({ item }) => item.store !== s.key));

  if (!items.length) {
    const v = LISTA_VACIA[lang] ?? LISTA_VACIA.es;
    // Igual que el HTML de ListaCompra.astro, que es el que se ve hasta el primer producto.
    return (
      <div className="ql-vacia">
        <div className="ql-head">
          <div><p className="ql-title">{v.title}</p><p className="ql-count" role="status">{v.count}</p></div>
          <button type="button" className="ql-close" aria-label={v.close} onClick={onClose}><Svg d={ICON.close} size={20} /></button>
        </div>
        <p className="ql-vacia-text">{v.text}</p>
        <p className="ql-subtitle">{v.others}</p>
        <ul className="ql-stores">
          {listaStores(cp).map((s) => (
            <li className="ql-store" key={s.key}><div className="ql-store-box"><span className="ql-store-top">
              <span className="ql-logo"><img src={STORE_BY_KEY[s.key].logo} alt="" width="22" height="22" /></span>
              <span className="ql-store-name">{s.label}</span><strong className="ql-store-total">{v.zero}</strong>
            </span></div></li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <>
      <header className="ql-head">
        <div>
          <h2 className="ql-title">{t.title}</h2>
          <p className="ql-count" role="status">{t.count(items.length)}</p>
        </div>
        <button type="button" className="ql-close" aria-label={t.close} onClick={onClose}><Svg d={ICON.close} size={20} /></button>
      </header>
      <div className="ql-body" ref={body}>
        <ul className="ql-items" ref={list}>
          {rows.map(({ item, entry }) => <Item key={listaUid(item)} item={item} entry={entry} t={t} lang={lang} />)}
        </ul>
        {total > 0 && <p className="ql-total"><span>{t.total}</span><strong>{fmt(total)}</strong></p>}
        {stores.length > 0 && <section aria-labelledby="ql-otros">
          <h3 className="ql-subtitle" id="ql-otros">{t.others}</h3>
          <ul className="ql-stores" aria-busy={live.some((r) => !r.entry)}>
            {stores.map((s) => <StoreBlock key={s.key} store={s} rows={live} t={t} />)}
          </ul>
          <p className="ql-note">{t.note(cp)}</p>
        </section>}
        <CestaCarrefour rows={rows} cp={cp} lang={lang} />
        <button type="button" className="ql-empty" onClick={clearLista}>{t.empty}</button>
      </div>
    </>
  );
}

export function mountLista(host, { lang = 'es', onClose }) {
  createRoot(host).render(<Panel lang={lang} onClose={onClose} />);
}
