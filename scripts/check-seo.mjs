// Valida el resultado estático, sin red ni cambios en los ficheros.
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { STORES } from '../src/data/supermercados.js';
import { STORES as ZONE_STORES } from '../src/data/comparadorZonas.js';

const STORE_KEYS = ZONE_STORES.map((s) => s.key);

const dist = fileURLToPath(new URL(`../${process.env.QF_OUT_DIR ?? 'dist'}/`, import.meta.url));
const origin = 'https://quefalta.es';
const read = (file) => readFile(path.join(dist, file), 'utf8');
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const links = (html) => [...html.matchAll(/<link\b[^>]*>/g)].map((m) => attrs(m[0]));
const plain = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const schemas = (html) => [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const fileForUrl = (url) => {
  const pathname = new URL(url).pathname;
  return pathname.endsWith('/') ? `${pathname.slice(1)}index.html` : pathname.slice(1);
};

const sitemapIndex = await read('sitemap-index.xml');
const sitemapFiles = [...sitemapIndex.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => fileForUrl(m[1]));
const urls = [];
for (const file of sitemapFiles) {
  for (const match of (await read(file)).matchAll(/<loc>(.*?)<\/loc>/g)) urls.push(match[1]);
}
assert(urls.length > 0, 'El sitemap no puede estar vacío');
assert.equal(new Set(urls).size, urls.length, 'URLs duplicadas en sitemap');
const pages = new Map();
for (const url of urls) {
  assert.equal(new URL(url).origin, origin, `Host no canónico: ${url}`);
  assert(url.endsWith('/'), `Falta barra final: ${url}`);
  assert(!/\/(join|inicio|404)(\/|$)/.test(new URL(url).pathname), `Página no indexable en sitemap: ${url}`);
  const html = await read(fileForUrl(url));
  pages.set(url, html);
  const canonical = links(html).filter((l) => l.rel === 'canonical');
  assert.equal(canonical.length, 1, `Canonical ausente o duplicado: ${url}`);
  assert.equal(canonical[0].href, url, `Canonical distinto del sitemap: ${url}`);
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1, `Se esperaba un H1: ${url}`);
  assert(!/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html), `Noindex en sitemap: ${url}`);
  assert(schemas(html).length >= 2, `Faltan datos de identidad: ${url}`);
}
for (const [url, html] of pages) {
  for (const alternate of links(html).filter((l) => l.rel === 'alternate' && l.hreflang)) {
    assert(pages.has(alternate.href), `Alternativa fuera del sitemap: ${alternate.href}`);
    assert(links(pages.get(alternate.href)).some((l) => l.rel === 'alternate' && l.href === url), `Hreflang no recíproco: ${url} → ${alternate.href}`);
  }
}
// Sitemap de imágenes: toda ficha cuyo schema Product lleva foto la declara.
const sitemapImages = new Set();
for (const file of sitemapFiles.filter((f) => f.startsWith('sitemap-fichas-'))) {
  for (const [, entry] of (await read(file)).matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    if (entry.includes('<image:loc>')) sitemapImages.add(entry.match(/<loc>(.*?)<\/loc>/)[1]);
  }
}
for (const [url, html] of pages) {
  if (!/\/supermerca(dos|ts)\/[^/]+\/p\/[^/]+\/$/.test(new URL(url).pathname)) continue;
  const product = schemas(html).map((s) => (s['@type'] === 'Product' ? s : s.mainEntity)).find((s) => s?.['@type'] === 'Product');
  assert(product, `Ficha sin schema Product: ${url}`);
  assert(!product.image || sitemapImages.has(url), `Ficha con foto pero sin imagen en el sitemap: ${url}`);
}
assert(sitemapImages.size > 0, 'El sitemap de fichas no declara ninguna imagen');
// Sitemap partido por tipo: las fichas, uno por cadena (astro.config.mjs).
assert(sitemapFiles.some((f) => /^sitemap-fichas-mercadona-\d+\.xml$/.test(f)), 'Falta el sitemap de fichas de Mercadona');
assert(sitemapFiles.some((f) => /^sitemap-pages-\d+\.xml$/.test(f)), 'Falta el sitemap de páginas');
for (const file of sitemapFiles.filter((f) => f.startsWith('sitemap-fichas-') && !f.startsWith('sitemap-fichas-ca-'))) {
  const store = file.match(/^sitemap-fichas-([a-z]+)-/)[1];
  for (const match of (await read(file)).matchAll(/<loc>(.*?)<\/loc>/g)) {
    const folder = store === 'esclat' ? 'bonpreu' : store;
    assert(new URL(match[1]).pathname.startsWith(`/supermercados/${folder}/p/`), `${match[1]} no es una ficha de ${store} (${file})`);
  }
}

// Enlaces internos: a una ficha generada se enlaza por su dirección limpia,
// nunca por la página base /producto/?p=… (noindex). Ver lib/fichas.js.
// Fichas generadas: /datos/fichas/<súper>.json ({ id: slug }). En la página base
// el id va con «~» en lugar de «*» (bonÀrea), ver productoApi.js.
const fichas = new Set();
const fichaUrls = new Set(urls.filter((u) => /^\/supermercados\/[^/]+\/p\/[^/]+\/$/.test(new URL(u).pathname)));
let fichasInJson = 0;
for (const store of STORE_KEYS) {
  const map = JSON.parse(await read(`datos/fichas/${store}.json`));
  // { id: slug } o { id: [slug, 'es'] } (ficha solo en castellano).
  for (const [id, value] of Object.entries(map)) {
    const slug = Array.isArray(value) ? value[0] : value;
    fichas.add(`${store}/${id.replace(/\*/g, '~')}`);
    fichasInJson += 1;
    const folder = store === 'esclat' ? 'bonpreu' : store;
    assert(fichaUrls.has(`${origin}/supermercados/${folder}/p/${slug}/`), `Ficha del JSON fuera del sitemap: ${store} ${id} → ${slug}`);
  }
}
assert.equal(fichasInJson, fichaUrls.size, 'El JSON de fichas y el sitemap no coinciden');
let baseLinks = 0;
for (const [url, html] of pages) {
  for (const match of html.matchAll(/href="\/producto\/\?p=([^"&]+)"/g)) {
    baseLinks += 1;
    const key = decodeURIComponent(match[1]);
    assert(!fichas.has(key), `Enlace a la página base de una ficha generada (${key}): ${url}`);
  }
  // Ni enlaces a la dirección antigua de las fichas (/producto/<súper>/<id>/): solo redirige.
  assert(!/href="\/producto\/[a-z]+\/[^"?]+\/"/.test(html), `Enlace a la dirección antigua de una ficha: ${url}`);
}
// La dirección antigua de cada ficha redirige a la nueva (muestra: la ficha del aceite Hacendado).
const legacy = await read('producto/mercadona/4241/index.html').catch(() => '');
if (legacy) {
  const to = legacy.match(/http-equiv="refresh" content="0; url=([^"]+)"/)?.[1];
  assert(to && fichaUrls.has(`${origin}${to}`), `La dirección antigua /producto/mercadona/4241/ no redirige a una ficha: ${to}`);
}

// Migas: lo visible y el BreadcrumbList dicen lo mismo.
for (const [url, html] of pages) {
  const nav = html.match(/<nav\b[^>]*aria-label="Ruta de navegaci(?:ón|ó)"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  const list = schemas(html).find((s) => s['@type'] === 'BreadcrumbList');
  if (!nav || !list) continue;
  const visible = [...nav.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => plain(m[1]));
  const declared = list.itemListElement.map((i) => plain(i.name));
  assert.deepEqual(visible, declared, `Migas distintas de su BreadcrumbList: ${url}`);
  assert.equal(list.itemListElement.at(-1).item, url, `La última miga no es la página: ${url}`);
}

for (const store of STORES) {
  const url = `${origin}/supermercados/${store.slug}/`;
  const html = pages.get(url);
  assert(html, `Falta la página de ${store.name}`);
  const data = schemas(html);
  const crumbs = data.find((s) => s['@type'] === 'BreadcrumbList');
  assert.equal(crumbs?.itemListElement.at(-1).item, url, `Ruta estructurada incorrecta: ${url}`);
  const faq = data.find((s) => s['@type'] === 'FAQPage');
  const visible = plain(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, ''));
  // [store].astro antepone la pregunta «¿Dónde veo el catálogo…?» si la cadena no la trae.
  const hasCatalogFaq = store.faqs.some((f) => /^¿Dónde (consulto|veo) el catálogo/.test(f.q));
  assert.equal(faq?.mainEntity.length, store.faqs.length + (hasCatalogFaq ? 0 : 1), `FAQ incompleta: ${url}`);
  for (const question of faq.mainEntity) {
    assert(visible.includes(plain(question.name)), `Pregunta no visible: ${url}`);
    assert(visible.includes(plain(question.acceptedAnswer.text)), `Respuesta no visible: ${url}`);
  }
}

// Categorías (/supermercados/<súper>/<categoría>/[n/]): productos en el HTML y
// enlazadas desde la página de su cadena.
const RESERVED_SUB = new Set(['ofertas', 'bajadas', 'marca-blanca', 'p', 'tiendas', 'ofertes', 'baixades', 'folleto', 'fullet', 'festivos', 'horario']);
// Páginas de festivos por fecha (/supermercados/abiertos/<festivo>/): no son cadenas.
const NOT_STORES = new Set(['abiertos', 'oberts']);
// En castellano (/supermercados/…) y en catalán (/ca/supermercats/…, solo las
// cadenas con productos en catalán).
const categoryOf = (u) => {
  const parts = new URL(u).pathname.split('/').filter(Boolean);
  const ca = parts[0] === 'ca' && parts[1] === 'supermercats';
  const rest = ca ? parts.slice(2) : parts[0] === 'supermercados' ? parts.slice(1) : null;
  if (!rest || rest.length < 2 || NOT_STORES.has(rest[0]) || RESERVED_SUB.has(rest[1])) return null;
  return { base: ca ? '/ca/supermercats' : '/supermercados', slug: rest[0], cat: rest[1], page: rest[2] ?? null, ca };
};
const categoryUrls = [...pages.keys()].filter((u) => categoryOf(u));
const categoryUrlsCa = categoryUrls.filter((u) => categoryOf(u).ca);
assert(categoryUrls.length - categoryUrlsCa.length >= 200, `Muy pocas páginas de categoría: ${categoryUrls.length}`);
assert(categoryUrlsCa.length >= 50, `Muy pocas páginas de categoría en catalán: ${categoryUrlsCa.length}`);
for (const url of categoryUrls) {
  const html = pages.get(url);
  const { base, slug, cat, page } = categoryOf(url);
  // Categoría padre («Frescos»): enlaza sus subcategorías. Categoría: productos con precio.
  if (/class="pdir-picks"/.test(html) && !/class="pdir-list"/.test(html)) {
    assert([...html.matchAll(new RegExp(`href="${base}/${slug}/[^/"]+/"`, 'g'))].length >= 2, `Categoría padre sin subcategorías: ${url}`);
  } else if (/class="cmp cmp-embedded"/.test(html)) {
    // Vista de catálogo (CATALOG_VIEW): tarjetas con precio, ya en el HTML.
    assert(/class="cmp-card-price"[^>]*>\s*<strong[^>]*>\d[\d.]*,\d{2}\s?€/.test(html.replace(/&nbsp;|&#160;/g, ' ')), `Categoría sin productos: ${url}`);
  } else {
    assert(/class="pdir-list"/.test(html) && /\d,\d{2}\s?€/.test(plain(html)), `Categoría sin productos: ${url}`);
  }
  if (!page) {
    assert(pages.get(`${origin}${base}/${slug}/`)?.includes(`href="${base}/${slug}/${cat}/"`), `La página de la cadena no enlaza su categoría: ${url}`);
  }
}

// Folletos: se ven en el visor con las páginas en el servidor de cada cadena. No
// se aloja ninguna y siempre se enlaza la web oficial.
const FLYER_PAGES = { lidl: 'www.lidl.es', aldi: 'www.aldi.es', bonpreu: 'ofertes.bonpreuesclat.cat', hiperdino: 'www.hiperdino.es', gadis: 'www.gadis.es', eroski: 'www.eroski.es', ahorramas: 'www.ahorramas.com', sorli: 'www.sorliclic.com', condis: 'folleto.condis.es', eljamon: 'www.supermercadoseljamon.com', hiperber: 'hiperber.com', plusfresc: 'www.plusfresc.cat', froiz: 'froiz.es', alcampo: 'www.compraonline.alcampo.es', consum: 'www.consum.es' };
const FLYERS_CA = ['lidl', 'aldi', 'bonpreu', 'eroski', 'sorli', 'condis', 'hiperber', 'plusfresc', 'alcampo', 'consum'];
for (const [store, host] of Object.entries(FLYER_PAGES)) {
  const versions = [[`/supermercados/${store}/folleto/`, `/supermercados/${store}/ofertas/`, '/supermercados/folletos/']];
  if (FLYERS_CA.includes(store)) versions.push([`/ca/supermercats/${store}/fullet/`, `/ca/supermercats/${store}/ofertes/`, '/ca/supermercats/fullets/']);
  for (const [page, offers, index] of versions) {
    const html = pages.get(`${origin}${page}`);
    assert(html, `Falta la página de folleto: ${page}`);
    assert(html.includes(`href="https://${host}/`), `Sin enlace al folleto oficial: ${page}`);
    for (const [, src] of html.matchAll(/<div class="fl-cover"[^>]*>\s*<img src="([^"]+)"/g)) {
      assert(src.startsWith('https://'), `Portada de folleto alojada en la web: ${page} ${src}`);
    }
    // Alcampo no tiene página de ofertas.
    if (pages.has(`${origin}${offers}`)) assert(pages.get(`${origin}${offers}`).includes(`href="${page}"`), `Las ofertas no enlazan el folleto: ${offers}`);
    assert(!html.includes(`<a class="fx-link">`), `Enlace sin dirección: ${page}`);
    assert(pages.get(`${origin}${index}`)?.includes(`href="${page}"`), `El índice no enlaza el folleto: ${page}`);
  }
}

const bonpreu = pages.get(`${origin}/supermercados/bonpreu/`);
// Desde el rediseño del 2026-11-13 la página abre con el catálogo y el texto va debajo.
assert(bonpreu.includes('QuéFalta es una app independiente'), 'Bonpreu: falta distinguir la app de la tienda oficial');
assert(bonpreu.includes('href="/supermercados/bonpreu/ofertas/"'), 'Bonpreu: falta el enlace a sus ofertas');
const h1 = (html) => plain(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
const home = pages.get(`${origin}/`);
assert(h1(home).includes('Comparador de precios de supermercados'), 'Falta el H1 del comparador');
assert(schemas(home).some((s) => s['@type'] === 'WebApplication'), 'Falta el esquema del comparador');
assert(home.includes('href="/precios/"'), 'La portada debe enlazar los precios por producto');
assert(!home.includes('cmp-modal'), 'El aviso de código postal no debe venir en el HTML');
const app = pages.get(`${origin}/como-funciona/`);
assert(app, 'Falta la página de la app');
assert(h1(app).includes('Tu lista de la compra, compartida'), 'Falta el H1 de lista compartida');
assert(app.includes('¿Podemos compartir la lista entre iPhone y Android?'), 'Falta el contenido entre plataformas');
assert(app.includes('Lidl requiere Plus'), 'La página de la app debe explicar el acceso a Lidl');

// Precios: escritos en el HTML. Una página sin tabla sería contenido vacío.
const priceUrls = [...pages.keys()].filter((url) => /\/precios\/[^/]+\/$/.test(url));
assert(priceUrls.length >= 20, `Muy pocas páginas de precios: ${priceUrls.length}`);
for (const url of priceUrls) {
  const html = pages.get(url);
  const body = html.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/)?.[1] ?? '';
  const rows = [...body.matchAll(/<tr\b/g)].length;
  assert(rows >= 4, `Tabla de precios incompleta: ${url}`);
  assert(/\d,\d{2}/.test(plain(body)), `Tabla sin precios: ${url}`);
  const faq = schemas(html).find((s) => s['@type'] === 'FAQPage');
  const visible = plain(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, ''));
  assert(faq, `Falta la FAQ: ${url}`);
  for (const question of faq.mainEntity) {
    assert(visible.includes(plain(question.name)), `Pregunta no visible: ${url}`);
    assert(visible.includes(plain(question.acceptedAnswer.text)), `Respuesta no visible: ${url}`);
  }
}

for (const url of [`${origin}/`, `${origin}/como-funciona/`, `${origin}/precios/`, `${origin}/supermercados/bonpreu/`]) {
  const html = pages.get(url);
  for (const match of html.matchAll(/<a\b[^>]*href="(\/[^"]*)"/g)) {
    const target = new URL(match[1], origin);
    if (target.pathname.startsWith('/join/')) continue;
    const pathname = target.pathname.endsWith('/') ? target.pathname : `${target.pathname}/`;
    await access(path.join(dist, pathname.slice(1), 'index.html'));
  }
}
for (const file of ['join/index.html', 'inicio/index.html', '404.html']) {
  assert(/name="robots"[^>]*content="[^"]*noindex/.test(await read(file)), `Falta noindex: ${file}`);
}
const inicio = await read('inicio/index.html');
assert(inicio.includes('property="og:title" content="Palabra de hoy · QuéFalta"'), 'Título social incorrecto para Palabra de hoy');
assert(inicio.includes('property="og:description" content="Un pequeño reto. Una nueva palabra cada día."'), 'Subtítulo social incorrecto para Palabra de hoy');
assert(inicio.includes('property="og:image" content="https://quefalta.es/apple-touch-icon.png?v=word-share-compact-1"'), 'Inicio debe compartir solo el icono compacto de la app');
assert(inicio.includes('property="og:image:width" content="180"'), 'Ancho OG incorrecto para el icono compacto');
assert(inicio.includes('property="og:image:height" content="180"'), 'Alto OG incorrecto para el icono compacto');
assert(inicio.includes('name="twitter:card" content="summary"'), 'Inicio debe usar una tarjeta social compacta');
const aasa = JSON.parse(await read('.well-known/apple-app-site-association'));
const aasaJson = JSON.parse(await read('.well-known/apple-app-site-association.json'));
assert.deepEqual(aasaJson, aasa, 'Las dos copias del AASA deben ser idénticas');
const components = aasa.applinks?.details?.flatMap((detail) => detail.components ?? []) ?? [];
for (const route of ['/join/*', '/inicio', '/inicio/*']) {
  assert(components.some((component) => component['/'] === route), `Falta la ruta AASA: ${route}`);
}
JSON.parse(await read('.well-known/assetlinks.json'));
console.log(`SEO OK: ${pages.size} URLs de sitemap (${sitemapFiles.length} ficheros), ${fichas.size} fichas sin enlaces a su página base (${baseLinks} enlaces a fichas sin página), ${categoryUrls.length} páginas de categoría (${categoryUrlsCa.length} en catalán), ${priceUrls.length} páginas de precios, ${STORES.length} supermercados, canonicals, hreflang, FAQ visible, enlaces y asociación de apps.`);
