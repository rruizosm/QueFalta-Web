// node --test scripts/folletos.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseValidity } from '../src/lib/folleto.js';
import {
  flyerPagePath, flyerText, flyersIn, longRange, parseAhorramasPages, parseAldiIndex, parseAldiRange, parseCatalanRange, parseEroskiIndex, parseEroskiRange, parseGadisIndex, parseGadisPages, parseHiperdinoIndex,
  parseLidlIndex, parseLidlRange, parseSpanishRange, parseNumericRange, parseHiperberDrive, parsePlusfrescIndex, parseFroizIndex, selectFlyers, selectAlcampo, parseConsumIndex, shortRange, todayInSpain, withIds,
} from '../src/lib/folletos.js';

test('Aldi: fechas entre dos meses y dentro del mismo', () => {
  assert.deepEqual(parseAldiRange('Nuestras ofertas del 30 de noviembre al 6 de diciembre - ALDI', 2026, 49), { from: '2026-11-30', to: '2026-12-06' });
  assert.deepEqual(parseAldiRange('ofertas del 7 al 13 de diciembre', 2026, 50), { from: '2026-12-07', to: '2026-12-13' });
});

test('Aldi: cambio de año y textos que no cuadran con la semana', () => {
  assert.deepEqual(parseAldiRange('del 28 de diciembre al 3 de enero', 2026, 53), { from: '2026-12-28', to: '2027-01-03' });
  assert.deepEqual(parseAldiRange('del 28 de diciembre al 3 de enero', 2027, 1), null);
  assert.equal(parseAldiRange('del 1 al 7 de marzo', 2026, 49), null);
  assert.equal(parseAldiRange('Folletos ALDI', 2026, 49), null);
});

test('Aldi: enlaces semanales sin repetir', () => {
  const html = '<a href="https://www.aldi.es/folleto/semanal-49-2026.html">a</a><a href="/folleto/semanal-49-2026.html?page=2">b</a><a href="/folleto/semanal-50-2026.html">c</a><a href="/folleto/juguetes-navidad.html">d</a>';
  assert.deepEqual(parseAldiIndex(html).map((f) => f.week), [49, 50]);
});

test('Lidl: fechas del título y enlaces', () => {
  assert.deepEqual(parseLidlRange('30/11/26-6/12/26'), { from: '2026-11-30', to: '2026-12-06' });
  assert.equal(parseLidlRange('Navidad 2026'), null);
  assert.equal(parseLidlRange('31/2/26-6/3/26'), null);
  const link = '<a href="https://www.lidl.es/l/folletos/folleto-bazar-30-11/ar/0">';
  assert.deepEqual(parseLidlIndex(link + link).map((f) => f.slug), ['folleto-bazar-30-11']);
});

test('Se descartan los caducados y alimentación va primero', () => {
  const flyers = [
    { kind: 'bazaar', from: '2026-11-30', to: '2026-12-06' },
    { kind: 'food', from: '2026-12-07', to: '2026-12-13' },
    { kind: 'food', from: '2026-11-30', to: '2026-12-06' },
    { kind: 'food', from: '2026-11-23', to: '2026-11-29' },
  ];
  assert.deepEqual(selectFlyers(flyers, '2026-11-30').map((f) => [f.kind, f.from, f.current]), [
    ['food', '2026-11-30', true], ['bazaar', '2026-11-30', true], ['food', '2026-12-07', false],
  ]);
});

test('Fechas en España y formato', () => {
  assert.equal(todayInSpain(new Date('2026-12-06T23:30:00Z')), '2026-12-07');
  assert.equal(shortRange({ from: '2026-11-30', to: '2026-12-06' }), '30 nov–6 dic');
  assert.equal(longRange({ from: '2026-12-07', to: '2026-12-13' }), 'del 7 al 13 de diciembre');
});

test('Fechas en catalán con artículo apostrofado', () => {
  assert.equal(longRange({ from: '2026-12-01', to: '2026-12-11' }, 'ca'), "de l'1 a l'11 de desembre");
});

test('Lidl: una errata en el año del título no da fechas imposibles', () => {
  assert.equal(parseLidlRange('14/12/16-20/12/26'), null);
  assert.deepEqual(parseLidlRange('28/12/26-3/1/27'), { from: '2026-12-28', to: '2027-01-03' });
});

test('Bonpreu: fechas normales y con artículo apostrofado', () => {
  assert.deepEqual(parseValidity('Preus vàlids de l’1 al 14 de desembre de 2026'), { from: '2026-12-01', to: '2026-12-14' });
  assert.deepEqual(parseValidity("Preus vàlids del 3 a l'11 de novembre de 2026"), { from: '2026-11-03', to: '2026-11-11' });
  assert.deepEqual(parseValidity('Preus vàlids del 29 de desembre al 11 de gener de 2027'), { from: '2026-12-29', to: '2027-01-11' });
});

test('HiperDino: visores y fechas', () => {
  const html = '<iframe src="https://folletos.hiperdino.es/ofertas-desde-el-4-de-diciembre-wd/?publitas_embed=maximized">'.repeat(2);
  assert.deepEqual(parseHiperdinoIndex(html), ['ofertas-desde-el-4-de-diciembre-wd']);
  assert.deepEqual(parseSpanishRange('DEL 4 AL 17 DE DICIEMBRE DE 2026 SOY LANGOSTINO'), { from: '2026-12-04', to: '2026-12-17' });
  assert.deepEqual(parseSpanishRange('del 28 de diciembre al 10 de enero de 2027'), { from: '2026-12-28', to: '2027-01-10' });
  assert.equal(parseSpanishRange('LOTES Y CESTAS Navidad 2026'), null);
});

test('Gadis: tarjetas y páginas', () => {
  const card = (path, name, dates) => `<a href="/folleto-online/${path}"><img alt="Imagen Folleto ${name}" src="x"/></a><p>Precios válidos desde el <strong>${dates}</strong></p><a href="/folleto-online/${path}">Ver folleto</a>`;
  const html = card('a', 'Gadis Galicia del 3 al 16', '03/12 al 16/12, 2026') + card('b', 'Gadis Galicia Especial Vinos', '28/12 al 10/01, 2027');
  assert.deepEqual(parseGadisIndex(html).map((f) => [f.url, f.from, f.to]), [
    ['https://www.gadis.es/folleto-online/a', '2026-12-03', '2026-12-16'],
    ['https://www.gadis.es/folleto-online/b', '2026-12-28', '2027-01-10'],
  ]);
  const img = (n) => `"https://assets.gadisa.es/uploads/booklet/gadis/G 3-12/G 3-12-${n}.webp"`;
  assert.deepEqual(parseGadisPages(img('0002') + img('0001') + img('0002').replaceAll(' ', '%20')), [
    'https://assets.gadisa.es/uploads/booklet/gadis/G%203-12/G%203-12-0001.webp',
    'https://assets.gadisa.es/uploads/booklet/gadis/G%203-12/G%203-12-0002.webp',
  ]);
});

test('Los especiales van al final y cada folleto tiene su identificador', () => {
  const flyers = withIds(selectFlyers([
    { kind: 'special', label: 'Revista Navidad', from: '2026-11-02', to: '2027-01-06' },
    { kind: 'food', from: '2026-12-14', to: '2026-12-20' },
    { kind: 'food', from: '2026-12-14', to: '2026-12-20' },
  ], '2026-12-11'));
  assert.deepEqual(flyers.map((f) => f.id), ['food-2026-12-14', 'food-2026-12-14-2', 'revista-navidad']);
});

test('Páginas de folleto: Bonpreu con su dirección y catalán solo donde hay tiendas', () => {
  assert.equal(flyerPagePath('esclat'), '/supermercados/bonpreu/folleto/');
  assert.equal(flyerPagePath('esclat', 'ca'), '/ca/supermercats/bonpreu/fullet/');
  assert.equal(flyerPagePath('hiperdino', 'ca'), null);
  assert.equal(flyerPagePath('mercadona'), null);
});

test('Sorli: fechas en catalán, con y sin cambio de año', () => {
  assert.deepEqual(parseCatalanRange('Royal 90 g Del 9 de desembre de 2026 al 5 de gener de 2027 Viu'), { from: '2026-12-09', to: '2027-01-05' });
  assert.deepEqual(parseCatalanRange('de l&#39;1 al 14 d&#39;abril de 2026'), { from: '2026-04-01', to: '2026-04-14' });
  assert.deepEqual(parseCatalanRange('del 28 de desembre a l’11 de gener de 2027'), { from: '2026-12-28', to: '2027-01-11' });
  assert.equal(parseCatalanRange('Preus vàlids tot el mes'), null);
});

const eroskiCard = (path, name, to) => `<div class="card" data-url="https://folletos.eroski.es/${path}" data-name="${name}" data-city="x"><div class="card-dates">Valido hasta: ${to}</div></div>`;

test('Eroski: un folleto por zona y formato, sin franquicias ni repetidos', () => {
  const city = eroskiCard('eroski/supermercados/city/esp/web-1q-city/', 'Folleto EROSKI City quincenal', '2026-12-16');
  const html = [
    eroskiCard('baleares1/center-mercat/web-1q-center/', 'Folleto EROSKI Center quincenal', '2026-12-15'),
    city, city,
    eroskiCard('eroski/supermercados/aliprox/eus/web/', 'Folleto EROSKI Aliprox quincenal', '2026-12-16'),
    eroskiCard('vegalsa/familia/familia/todas/web/', 'Folleto EROSKI Familia quincenal', '2026-12-17'),
    eroskiCard('eroski/hipermercados/hiper/eus/web/', 'Folleto EROSKI Hiper quincenal', '2026-12-16'),
    eroskiCard('eroski/monografico-encargos/esp/especial/', 'Especial EROSKI Encargos Navidad', '2027-01-06'),
    eroskiCard('eroski/fidelizacion/esp/web-brio/', 'Fidelización Brio', '2027-01-31'),
  ].join('');
  const flyers = withIds(selectFlyers(parseEroskiIndex(html), '2026-12-11'));
  assert.deepEqual(flyers.map((f) => [f.id, f.current]), [
    ['hiper-pv', true], ['city-esp', true], ['familia-ga', true], ['center-ib', true], ['encargos-navidad', true],
  ]);
  assert.equal(flyerText(flyers[0]).title, 'Folleto Hiper · País Vasco y Navarra');
  assert.equal(flyerText(flyers[0]).dates, 'Hasta el 16 de diciembre');
  assert.deepEqual(flyersIn(flyers, 'ca').map((f) => f.id), ['center-ib']);
});

test('Eroski: las fechas de la portada, no las de una sección', () => {
  const text = 'Supermerkatuak Del 26/11 al 16/12 y mostradores del 26/11 al 09/12';
  assert.deepEqual(parseEroskiRange(text, '2026-12-17'), { from: '2026-11-26', to: '2026-12-16' });
  assert.deepEqual(parseEroskiRange('mostradores del 17/12 al 24/12. Del 17/12 al 5/01', '2027-01-06'), { from: '2026-12-17', to: '2027-01-05' });
  assert.deepEqual(parseEroskiRange('Oferta válida del 5 de noviembre de 2026 al 6 de enero de 2027', '2027-01-06'), { from: '2026-11-05', to: '2027-01-06' });
  assert.equal(parseEroskiRange('del 26/11 al 09/12', '2026-12-16'), null);
});

test('Eroski: el folleto siguiente empieza al acabar el vigente', () => {
  const html = eroskiCard('eroski/supermercados/city/esp/web-2q-city/', 'City', '2026-12-31') + eroskiCard('eroski/supermercados/city/esp/web-1q-city/', 'City', '2026-12-16');
  const flyers = withIds(selectFlyers(parseEroskiIndex(html), '2026-12-11'));
  assert.deepEqual(flyers.map((f) => [f.id, f.from, f.current]), [['city-esp', null, true], ['city-esp-2026-12-17', '2026-12-17', false]]);
});

test('Ahorramás: páginas del visor y folleto sin fechas', () => {
  const pages = parseAhorramasPages({ a: 'ahorramas1226q2', c: { w: 1420, h: 1004, p: { np: 14, n: 'datos/normal/', z: 'datos/hires/', t: 'datos/thumb/' } } });
  assert.equal(pages.length, 14);
  assert.equal(pages[1].src, 'https://folletos.ahorramas.com/actual/datos/normal/2.jpg?v=ahorramas1226q2');
  const [flyer] = withIds(selectFlyers([{ kind: 'weekly', from: null, to: null }], '2026-12-11'));
  assert.deepEqual([flyer.id, flyer.current, flyerText(flyer).dates, flyerText(flyer).expiry, longRange(flyer)], ['weekly-actual', true, 'Folleto actual', '', '']);
});

test('Fechas con números: Hiperber y Plusfresc', () => {
  assert.deepEqual(parseNumericRange('027_FOLLETO HIPERBER DEL 03-12 AL 16-12-2026_OPTIMIZADO.pdf'), { from: '2026-12-03', to: '2026-12-16' });
  assert.deepEqual(parseNumericRange('Del 08/12/2026 al 14/12/2026'), { from: '2026-12-08', to: '2026-12-14' });
  assert.deepEqual(parseNumericRange('del 29-12 al 11-01-2027'), { from: '2026-12-29', to: '2027-01-11' });
  assert.equal(parseNumericRange('Del 31/02/2026 al 14/03/2026'), null);
  assert.equal(parseNumericRange('Navidad 2026'), null);
});

test('Hiperber y Plusfresc: visor de Drive y fichas', () => {
  assert.equal(parseHiperberDrive('<iframe src="https://drive.google.com/file/d/1ftEAkjsyHVoluGEXqEUFCrIpQXvD9mH-/preview" width="640">'), '1ftEAkjsyHVoluGEXqEUFCrIpQXvD9mH-');
  assert.equal(parseHiperberDrive('<p>sin folleto</p>'), null);
  const html = '<a href="https://www.plusfresc.cat/oferta/un-nadal-per-recordar/" title="UN NADAL PER RECORDAR"><img></a><a href="https://www.plusfresc.cat/oferta/un-nadal-per-recordar/" title="UN NADAL PER RECORDAR">x</a>';
  assert.deepEqual(parsePlusfrescIndex(html), [{ url: 'https://www.plusfresc.cat/oferta/un-nadal-per-recordar/', title: 'UN NADAL PER RECORDAR' }]);
});

test('Froiz: título, fechas, PDF y portada de cada tarjeta', () => {
  const opts = (pdf, n) => `data-flipbook-options="{&quot;pdfUrl&quot;:&quot;${pdf.replace(/\//g, '\\/')}&quot;,&quot;lightboxThumbnailUrl&quot;:&quot;https:\\/\\/froiz.es\\/wp-content\\/uploads\\/real3d-flipbook\\/flipbook_${n}\\/thumb.jpg?123&quot;}"`;
  const card = (title, dates, pdf) => `<h3>${title}</h3><p>${dates}</p><a class="x">Ver online</a><a href="${pdf}">Descargar</a><span>Compartir</span>`;
  const a = 'https://froiz.es/wp-content/uploads/2026/12/Super.pdf';
  const b = 'https://froiz.es/wp-content/uploads/2025/11/Juguetes.pdf';
  const html = `<div ${opts(a, 112)}></div><h2>Nuestros Folletos</h2>${card('Súper FROIZ', 'Del 02 al 16 de diciembre de 2026', a)}${card('Catálogo Juguetes', 'Precios válidos hasta el 5 de enero de 2027', b)}<p>Newsletter</p>`;
  assert.deepEqual(parseFroizIndex(html), [
    { url: a, title: 'Súper FROIZ', from: '2026-12-02', to: '2026-12-16', cover: 'https://froiz.es/wp-content/uploads/real3d-flipbook/flipbook_112/thumb.jpg' },
    { url: b, title: 'Catálogo Juguetes', from: null, to: '2027-01-05', cover: null },
  ]);
});

test('Etiquetas en los dos idiomas', () => {
  const flyer = { kind: 'weekly', label: { es: 'Ofertas de frescos', ca: 'Ofertes de frescos' }, from: '2026-12-08', to: '2026-12-14', pages: [] };
  assert.equal(flyerText(flyer, 'es').name, 'Ofertas de frescos');
  assert.equal(flyerText(flyer, 'ca').name, 'Ofertes de frescos');
  assert.equal(withIds([flyer])[0].id, 'ofertas-de-frescos');
});

test('Alcampo: solo la edición nacional programada, la de más tiendas por nombre', () => {
  const pub = (title, tags, on = '2026-12-15T00:00:00+01:00', off = '2027-01-01T00:00:00+01:00') => ({
    title, state: 'online', metatag_ids: Array(tags).fill(1), schedule_online_at: on, schedule_offline_at: off,
    public_url: `https://view.publitas.com/p/${tags}/`, cover_url: 'https://view.publitas.com/p/cover_page.jpg?ts=1&size=at800',
  });
  const list = selectAlcampo([
    pub('GOURMET_HG_NACIONAL | Gourmet', 17), pub('GOURMET_SST | Gourmet', 12), pub('GOURMET_HG_UNICO_MADRID | Gourmet', 14),
    pub('REGALOS_2_HG | Los Regalos que nos gustan', 27), pub('alcampo TRAFICO 27_2026_Canarias', 3),
    pub('JUGUETES 2 | Catálogo Juguetes', 48), pub('JUGUETES 2_CAT| Catálogo Juguetes', 5),
    { ...pub('BBQ_ESPECIAL BARBACOA 2026', 0) }, { ...pub('Viejo', 3), schedule_online_at: null },
  ]);
  assert.deepEqual(list.map((f) => f.label), ['Gourmet', 'Regalos', 'Juguetes']);
  assert.equal(list[0].url, 'https://view.publitas.com/p/17/');
  assert.deepEqual([list[0].from, list[0].to], ['2026-12-15', '2026-12-31']);
  assert.match(list[0].cover, /size=at600/);
});

test('Consum: la edición en castellano más reciente', () => {
  const base = 'https://www.consum.es/content/docs';
  const html = `<a href="${base}/20261119/folleto/CS-0011.V.0.0/index.html"></a><a href="${base}/20261119/folleto/CS-0011.E.0.0/index.html"></a>
    <a href="${base}/20261022/folleto/CS-0011.E.0.0/index.html"></a><a href="${base}/20261119/folleto/CS-0011.E.M.P/index.html"></a>`;
  assert.deepEqual(parseConsumIndex(html), { url: `${base}/20261119/folleto/CS-0011.E.0.0/index.html`, edition: 'CS-0011.E.0.0', from: '2026-11-19' });
  assert.equal(parseConsumIndex('<p>nada</p>'), null);
});
