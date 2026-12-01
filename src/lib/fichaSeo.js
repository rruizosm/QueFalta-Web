// SEO de las fichas generadas (castellano y catalán): nombres únicos, <title>,
// description y datos estructurados. Lo usan pages/supermercados/[store]/p/[slug].astro
// y pages/ca/supermercats/[store]/p/[slug].astro. La ficha visible es Ficha.jsx.

import { breadcrumbSchema } from './migas.js';
import { largeImage, productImageAlt } from './productoApi.js';
import { euro } from './preciosFormato.js';
import {
  compareRows, directAnswer, isAlt, ppuOf, prettyBrand, productFaqs, productName, storeName, verdict,
} from './fichaProducto.js';
import { textos } from './fichaTextos.js';

/**
 * Nombre de cada ficha (H1 y <title>): producto + marca + tamaño, en caja
 * normal (productName). Si dos fichas de la misma cadena coinciden, se añade el
 * formato; si aún coinciden (la cadena publica dos veces el mismo producto), el
 * primero por id se queda igual y los demás llevan «(2)», «(3)»… Devuelve los
 * nombres en el orden de `pages`.
 */
export function uniqueProductNames(pages) {
  const key = (n) => `${n.store}|${n.name.toLowerCase()}`;
  const count = (list) => {
    const seen = new Map();
    for (const n of list) seen.set(key(n), (seen.get(key(n)) ?? 0) + 1);
    return (n) => seen.get(key(n)) ?? 0;
  };
  let named = pages.map((page) => ({ store: page.store, name: productName(page) }));
  let times = count(named);
  named = named.map((n, i) => {
    const format = pages[i].detail.format;
    return times(n) > 1 && format && !n.name.toLowerCase().includes(format.toLowerCase()) ? { ...n, name: `${n.name} (${format})` } : n;
  });
  times = count(named);
  const order = new Map();
  pages.map((p, i) => i).filter((i) => times(named[i]) > 1)
    .sort((x, y) => String(pages[x].id).localeCompare(String(pages[y].id)))
    .forEach((i) => {
      const k = key(named[i]);
      order.set(i, (order.get(k) ?? 0) + 1);
      order.set(k, order.get(i));
    });
  return named.map((n, i) => (order.get(i) > 1 ? `${n.name} (${order.get(i)})` : n.name));
}

const TAILS = {
  es: {
    alone: (s) => [`: precio en ${s} | QuéFalta`, `: precio en ${s}`],
    alt: (s, n) => [`: precio en ${s} y alternativas en ${n} súper | QuéFalta`, `: precio en ${s} y alternativas en ${n} súper`, `: precio en ${s} y alternativas`],
    same: (s, n) => [`: precio en ${s} y ${n} súper más | QuéFalta`, `: precio en ${s} y ${n} súper más`],
    desc: (name, price, ppu, s) => `${name} a ${price}${ppu ? ` (${ppu})` : ''} en ${s}.`,
    prices: (date) => ` Precios del ${date}.`,
  },
  ca: {
    alone: (s) => [`: preu a ${s} | QuéFalta`, `: preu a ${s}`],
    alt: (s, n) => [`: preu a ${s} i alternatives a ${n} súpers | QuéFalta`, `: preu a ${s} i alternatives a ${n} súpers`, `: preu a ${s} i alternatives`],
    same: (s, n) => [`: preu a ${s} i ${n} súpers més | QuéFalta`, `: preu a ${s} i ${n} súpers més`],
    desc: (name, price, ppu, s) => `${name} a ${price}${ppu ? ` (${ppu})` : ''} a ${s}.`,
    prices: (date) => ` Preus del ${date}.`,
  },
};

const UNIT_CODE = { kg: 'KGM', l: 'LTR', ud: 'C62' };

/**
 * <title>, description, datos estructurados y metas de una ficha generada.
 * `url`: dirección absoluta de la ficha; `site`: Astro.site.
 */
export function fichaSeo({ page, name, updated, crumbs, url, site, lang = 'es' }) {
  const L = TAILS[lang] ?? TAILS.es;
  const T = textos(lang);
  const d = page.detail;
  const alt = isAlt(page);
  const same = page.same ?? [];
  const sName = storeName(page.store);
  const rows = compareRows(page);
  const v = verdict(page, lang);
  const ppu = ppuOf(d);
  const brand = prettyBrand(page.kind === 'own' ? page.ownBrand : d.brand);
  const image = largeImage(d.image);

  // El título lleva siempre el nombre completo (con tamaño y distintivo: así es
  // único). Se elige la cola más larga que quepa en 70 caracteres; si ninguna
  // cabe, la más corta: antes que perder la comparación (lo que nos distingue) se
  // quita la marca del sitio. Google corta por píxeles, no rompe el título.
  const tails = alt && rows.length < 2 ? L.alone(sName) : alt ? L.alt(sName, page.similarStores) : L.same(sName, same.length);
  const title = tails.map((t) => `${name}${t}`).find((t) => t.length <= 70) ?? `${name}${tails.at(-1)}`;
  const head = `${L.desc(name, euro(d.price), ppu, sName)}${v ? ` ${v.text}.` : ''}`;
  const withDate = `${head}${L.prices(T.date(updated))}`;
  const description = withDate.length <= 160 ? withDate : head;

  const digits = (d.ean ?? '').replace(/\D/g, '');
  const gtin = digits.length === 13 ? { gtin13: digits } : digits.length === 8 ? { gtin8: digits } : digits.length === 14 ? { gtin14: digits } : digits ? { gtin: digits } : {};
  const validUntil = new Date(Date.parse(`${updated}T00:00:00Z`) + 7 * 86400000).toISOString().slice(0, 10);
  const offerOf = (o, withUrl) => ({
    '@type': 'Offer',
    price: o.price.toFixed(2),
    priceCurrency: 'EUR',
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
    priceValidUntil: validUntil,
    ...(withUrl ? { url } : {}),
    seller: { '@type': 'Organization', name: storeName(o.store) },
    ...(o.ppu != null && UNIT_CODE[o.unit] ? {
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: o.ppu.toFixed(2),
        priceCurrency: 'EUR',
        referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: UNIT_CODE[o.unit] },
      },
    } : {}),
  });
  const offers = alt ? offerOf(d, true) : {
    '@type': 'AggregateOffer',
    priceCurrency: 'EUR',
    lowPrice: Math.min(d.price, ...same.map((o) => o.price)).toFixed(2),
    highPrice: Math.max(d.price, ...same.map((o) => o.price)).toFixed(2),
    offerCount: same.length + 1,
    offers: [offerOf(d, true), ...same.map((o) => offerOf(o, false))],
  };
  const faqs = productFaqs(page, name, updated, lang);
  const schemas = [
    breadcrumbSchema(crumbs, site, url),
    {
      '@context': 'https://schema.org',
      '@type': 'ItemPage',
      '@id': url,
      url,
      name: title,
      inLanguage: lang === 'ca' ? 'ca' : 'es-ES',
      dateModified: updated,
      isPartOf: { '@type': 'WebSite', name: 'QuéFalta', url: site?.href },
      publisher: { '@type': 'Organization', name: 'QuéFalta', url: site?.href },
      mainEntity: {
        '@type': 'Product',
        '@id': `${url}#product`,
        name,
        ...(image ? { image } : {}),
        ...(brand ? { brand: { '@type': 'Brand', name: brand } } : {}),
        ...(d.category ? { category: d.category } : {}),
        description: d.info.description ?? directAnswer(page, name, updated, lang),
        ...gtin,
        url,
        offers,
      },
    },
    ...(faqs.length ? [{
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    }] : []),
  ];

  return {
    title,
    description,
    schemas,
    image,
    imageAlt: productImageAlt(d, sName, lang),
    ogMeta: [
      { property: 'product:price:amount', content: d.price.toFixed(2) },
      { property: 'product:price:currency', content: 'EUR' },
      ...(brand ? [{ property: 'product:brand', content: brand }] : []),
    ],
  };
}
