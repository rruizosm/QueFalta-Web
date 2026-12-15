// Comportamiento del visor de folletos (VisorFolleto.astro). Sin dependencias.
//
// La dirección manda: #ver=<id>&p=<página> abre el visor. Los enlaces de la
// página son #ver=… normales (añaden una entrada al historial, así que «atrás»
// lo cierra); pasar página solo la reescribe.
import { track } from './track.js';

const WIDE = 900; // px de ancho a partir de los que caben dos páginas
const MAX_ZOOM = 4;
const STEP = 1.5;

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

export function initVisor(dialog) {
  const $ = (sel) => dialog.querySelector(sel);
  const { lang, name } = dialog.dataset;
  const ca = lang === 'ca';
  const stage = $('.vf-stage');
  const scroll = $('.vf-scroll');
  const spread = $('.vf-spread');
  let embed = $('.vf-embed');
  const grid = $('.vf-grid');
  const count = $('.vf-count');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  let flyers = null; // folletos vigentes (datos.json)
  let flyer = null; // el que se está viendo
  let views = []; // «vueltas» del folleto: [[1], [2, 3], …]; 'card' = la ficha
  let at = 0; // vuelta actual
  let zoom = 1;
  let opened = false; // abierto desde un enlace de la página: cerrar = volver atrás

  // ── Datos ────────────────────────────────────────────────────────────────
  const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
  async function load() {
    if (flyers) return flyers;
    const res = await fetch(dialog.dataset.src);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const now = today();
    flyers = (await res.json()).flyers.filter((f) => !f.to || f.to >= now).map(({ text, ...f }) => ({ ...f, ...text[lang] }));
    return flyers;
  }

  const readHash = () => {
    const q = new URLSearchParams(location.hash.slice(1));
    return q.get('ver') ? { id: q.get('ver'), page: Math.max(1, Number.parseInt(q.get('p'), 10) || 1) } : null;
  };
  const writeHash = () => {
    const page = currentPage();
    history.replaceState(history.state, '', `#ver=${flyer.id}${page > 1 ? `&p=${page}` : ''}`);
  };

  // ── Vueltas ──────────────────────────────────────────────────────────────
  const wide = () => stage.clientWidth >= WIDE && stage.clientWidth > stage.clientHeight * 1.15;

  function buildViews() {
    const n = flyer.pages.length;
    if (!wide()) return [...Array.from({ length: n }, (_, i) => [i + 1]), ['card']];
    // Como en papel: portada sola (con la ficha al lado) y luego de dos en dos.
    const list = [['card', 1]];
    for (let p = 2; p <= n; p += 2) list.push(p + 1 <= n ? [p, p + 1] : [p, 'card']);
    if (n % 2) list.push(['card']);
    return list;
  }
  const currentPage = () => views[at]?.find((v) => v !== 'card') ?? flyer.pages.length;
  const viewOf = (page) => Math.max(0, views.findIndex((v) => v.includes(Math.min(page, flyer.pages.length))));

  // ── Pintado ──────────────────────────────────────────────────────────────
  function message(kind) {
    const box = $('.vf-msg');
    box.dataset.show = kind ?? '';
    // Sin el folleto a mano (no se pudieron leer los datos) vale el enlace de la página.
    const href = flyer?.url ?? document.querySelector('[data-fl-official]')?.href;
    const link = box.querySelector('a');
    link.hidden = !href;
    if (href) link.href = href;
  }

  /** Los folletos entre los que se salta: los de la misma zona. */
  const siblings = () => flyers.filter((f) => f.viewable && f.zone === flyer.zone);

  function card(end) {
    const node = $('#vf-card').content.firstElementChild.cloneNode(true);
    const kicker = node.querySelector('.vf-card-kicker');
    kicker.textContent = end ? kicker.dataset.end : name;
    node.querySelector('.vf-card-title').textContent = flyer.title;
    node.querySelector('.vf-card-dates').textContent = flyer.dates;
    const others = siblings().filter((f) => f !== flyer).slice(0, 3);
    if (others.length) {
      const box = node.querySelector('.vf-card-others');
      box.hidden = false;
      box.querySelector('ul').append(...others.map((f) => el('li', {}, el('button', { type: 'button', onclick: () => open(f.id, 1) }, `${f.name} · ${f.short}`))));
    }
    return node;
  }

  const pageAlt = (p) => `${ca ? 'Pàgina' : 'Página'} ${p} de ${flyer.pages.length} · ${name}, ${flyer.title}`;

  function pageNode(p) {
    const page = flyer.pages[p - 1];
    const img = el('img', { alt: pageAlt(p), draggable: false, decoding: 'async' });
    const fig = el('div', { className: 'vf-page is-loading' }, img);
    fig.dataset.page = p;
    img.onload = () => {
      fig.classList.remove('is-loading');
      // La proporción declarada puede no ser exacta: manda la de la imagen.
      const { naturalWidth: w, naturalHeight: h } = img;
      if (w && Math.abs(w / h - page.w / page.h) > 0.01) { page.w = w; page.h = h; layout(); }
    };
    img.onerror = () => {
      // Si falla la versión grande, vuelve a la normal; si falla esa, se avisa.
      if (page.hd && img.src === page.hd) { page.hd = null; img.src = page.src; return; }
      if (fig.isConnected) message('error');
    };
    img.src = page.src;
    return fig;
  }

  function render(dir = 0) {
    const view = views[at];
    message(null);
    spread.replaceChildren(...view.map((v) => (v === 'card' ? card(at > 0) : pageNode(v))));
    zoom = 1;
    scroll.scrollTo(0, 0);
    layout();
    if (dir && !calm.matches) {
      spread.animate(
        [{ opacity: 0, transform: `translateX(${dir * 36}px)` }, { opacity: 1, transform: 'none' }],
        { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    }
    const nums = view.filter((v) => v !== 'card');
    count.textContent = nums.length ? `${nums.join('-')} de ${flyer.pages.length}` : '';
    $('[data-vf="prev"]').disabled = at === 0;
    $('[data-vf="next"]').disabled = at === views.length - 1;
    // Adelanta la carga de las páginas vecinas.
    for (const v of [...(views[at + 1] ?? []), ...(views[at - 1] ?? [])]) {
      if (v !== 'card') new Image().src = flyer.pages[v - 1].src;
    }
  }

  /** Ajusta el tamaño de las páginas al hueco (y al zoom). */
  function layout() {
    if (!flyer || flyer.embed) return;
    const style = getComputedStyle(scroll);
    const W = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const H = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const view = views[at];
    const pages = view.filter((v) => v !== 'card').map((v) => flyer.pages[v - 1]);
    const ratio = pages.reduce((sum, p) => sum + p.w / p.h, 0);
    // Con la ficha al lado, las páginas tienen solo la mitad del ancho.
    const share = view.includes('card') && pages.length ? 0.5 : 1;
    const h = pages.length ? Math.min(H, (W * share) / ratio) * zoom : H;
    for (const fig of spread.querySelectorAll('.vf-page')) {
      const p = flyer.pages[fig.dataset.page - 1];
      const width = h * (p.w / p.h);
      fig.style.width = `${Math.floor(width)}px`;
      fig.style.height = `${Math.floor(h)}px`;
      // Letra pequeña: con mucha pantalla o zoom, la versión grande.
      if (p.hd && width * Math.min(devicePixelRatio || 1, 2) > 820) {
        const img = fig.firstElementChild;
        if (img.src !== p.hd) img.src = p.hd;
      }
    }
    dialog.classList.toggle('is-zoomed', zoom > 1);
    $('[data-vf="out"]').disabled = zoom <= 1;
    $('[data-vf="in"]').disabled = zoom >= MAX_ZOOM || !pages.length;
  }

  /** Zoom manteniendo quieto el punto (x, y) de la pantalla. */
  function setZoom(value, x, y) {
    const next = Math.min(MAX_ZOOM, Math.max(1, value));
    if (!flyer || flyer.embed || next === zoom || !spread.querySelector('.vf-page')) return;
    const box = scroll.getBoundingClientRect();
    const px = x ?? box.left + box.width / 2;
    const py = y ?? box.top + box.height / 2;
    const before = spread.getBoundingClientRect();
    const fx = (px - before.left) / before.width;
    const fy = (py - before.top) / before.height;
    zoom = next;
    layout();
    const after = spread.getBoundingClientRect();
    scroll.scrollLeft += after.left + fx * after.width - px;
    scroll.scrollTop += after.top + fy * after.height - py;
  }

  function go(delta) {
    if (!flyer || flyer.embed) return;
    const next = Math.min(views.length - 1, Math.max(0, at + delta));
    if (next === at) return;
    at = next;
    render(Math.sign(delta));
    writeHash();
  }

  // ── Rejilla de páginas ───────────────────────────────────────────────────
  function toggleGrid(show = grid.hidden) {
    if (!flyer || flyer.embed) return;
    grid.hidden = !show;
    $('.vf-tools [data-vf="grid"]').setAttribute('aria-expanded', String(show));
    if (!show) return;
    const list = grid.querySelector('ol');
    if (list.dataset.id !== flyer.id) {
      list.dataset.id = flyer.id;
      list.replaceChildren(...flyer.pages.map((p, i) => {
        const img = el('img', { alt: '', loading: 'lazy', decoding: 'async' });
        img.style.aspectRatio = `${p.w} / ${p.h}`;
        img.src = p.thumb ?? p.src;
        const onclick = () => { at = viewOf(i + 1); toggleGrid(false); render(); writeHash(); };
        return el('li', {}, el('button', { type: 'button', ariaLabel: pageAlt(i + 1), onclick }, img, el('span', { textContent: i + 1 })));
      }));
    }
    const now = currentPage();
    [...list.children].forEach((li, i) => li.firstElementChild.toggleAttribute('data-now', i + 1 === now));
    list.children[now - 1]?.scrollIntoView({ block: 'center' });
    list.children[now - 1]?.firstElementChild.focus({ preventScroll: true });
  }

  // ── Abrir y cerrar ───────────────────────────────────────────────────────
  /** Folleto que sigue al que se está viendo. */
  const another = () => {
    const list = siblings();
    return list.length > 1 ? list[(list.indexOf(flyer) + 1) % list.length] : null;
  };

  // Marco nuevo cada vez: cambiar la dirección del que hay añadiría una entrada al
  // historial y «atrás» dejaría de cerrar el visor.
  function setEmbed(src) {
    const next = embed.cloneNode();
    next.removeAttribute('src');
    next.hidden = !src;
    if (src) Object.assign(next, { title: flyer.title, src });
    embed.replaceWith(next);
    embed = next;
  }

  async function open(id, page) {
    if (!dialog.open) dialog.showModal();
    grid.hidden = true;
    if (flyer?.id !== id) {
      flyer = null;
      spread.replaceChildren();
      dialog.dataset.mode = 'wait';
      message('loading');
      try {
        await load();
      } catch {
        message('error');
        return;
      }
      // Se cerró o se cambió de folleto mientras cargaba.
      if (!dialog.open || flyer) return;
      flyer = flyers.find((f) => f.id === id && f.viewable) ?? null;
      if (!flyer) {
        message('gone');
        return;
      }
      track('folleto_abrir', { cadena: name, folleto: id });
    }
    $('.vf-title strong').textContent = `${name} · ${flyer.title}`;
    $('.vf-title span').textContent = flyer.dates;
    $('.vf-official').href = flyer.url;
    $('.vf-expiry').textContent = flyer.expiry;
    $('.vf-expiry').hidden = !flyer.expiry;
    $('[data-vf="another"]').hidden = !another();
    dialog.dataset.mode = flyer.embed ? 'embed' : 'pages';
    setEmbed(flyer.embed);
    if (flyer.embed) {
      message(null);
      history.replaceState(history.state, '', `#ver=${flyer.id}`);
      return;
    }
    views = buildViews();
    at = viewOf(page);
    render();
    writeHash();
  }

  const close = () => { if (dialog.open) dialog.close(); };
  dialog.addEventListener('close', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    setEmbed(null);
    // El visor incrustado puede haber añadido sus propias entradas al historial:
    // volver atrás no llegaría a la página sin folleto.
    const wasOpened = opened && !flyer?.embed;
    flyer = null;
    opened = false;
    if (!readHash()) return; // ya se ha cerrado con «atrás»
    // Abierto desde la página: se deshace esa entrada del historial.
    if (wasOpened) history.back();
    else history.replaceState(history.state, '', location.pathname + location.search);
  });

  const sync = () => {
    const target = readHash();
    if (target) open(target.id, target.page);
    else close();
  };
  window.addEventListener('hashchange', sync);
  document.addEventListener('click', (e) => {
    if (!dialog.contains(e.target) && e.target.closest?.('a[href^="#ver="]')) opened = true;
  });

  // ── Controles ────────────────────────────────────────────────────────────
  const actions = {
    close,
    prev: () => go(-1),
    next: () => go(1),
    grid: () => toggleGrid(),
    in: () => setZoom(zoom * STEP),
    out: () => setZoom(zoom / STEP),
    full: () => (document.fullscreenElement ? document.exitFullscreen() : dialog.requestFullscreen()),
    another: () => { const f = another(); if (f) open(f.id, 1); },
  };
  dialog.addEventListener('click', (e) => {
    const button = e.target.closest('[data-vf]');
    if (button) actions[button.dataset.vf]?.();
  });
  if (!dialog.requestFullscreen) $('[data-vf="full"]').hidden = true; // iPhone

  // Esc cierra primero la rejilla.
  dialog.addEventListener('cancel', (e) => {
    if (grid.hidden) return;
    e.preventDefault();
    toggleGrid(false);
  });
  dialog.addEventListener('keydown', (e) => {
    if (!flyer || flyer.embed || !grid.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = {
      ArrowLeft: () => go(-1), ArrowRight: () => go(1), Home: () => go(-views.length), End: () => go(views.length), '+': actions.in, '-': actions.out,
    }[e.key];
    if (!key) return;
    e.preventDefault();
    key();
  });

  // Ratón: pulsar amplía; con zoom, arrastrar desplaza.
  let drag = null;
  scroll.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !e.target.closest('.vf-page')) return;
    drag = { x: e.clientX, y: e.clientY, left: scroll.scrollLeft, top: scroll.scrollTop, moved: false };
    e.preventDefault();
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (zoom > 1) { scroll.scrollLeft = drag.left - dx; scroll.scrollTop = drag.top - dy; }
  });
  window.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const { x, moved } = drag;
    drag = null;
    if (!moved) setZoom(zoom > 1 ? 1 : 2, e.clientX, e.clientY);
    else if (zoom === 1 && Math.abs(e.clientX - x) > 60) go(e.clientX < x ? 1 : -1);
  });
  scroll.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    setZoom(zoom * Math.exp(-e.deltaY / 300), e.clientX, e.clientY);
  }, { passive: false });

  // Táctil: deslizar pasa página, pellizcar amplía y doble toque acerca.
  let touch = null;
  let lastTap = 0;
  const gap = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  scroll.addEventListener('touchstart', (e) => {
    const t = e.touches;
    if (t.length === 2) touch = { pinch: gap(t), zoom };
    else if (t.length === 1) touch = { x: t[0].clientX, y: t[0].clientY };
  }, { passive: true });
  scroll.addEventListener('touchmove', (e) => {
    const t = e.touches;
    if (!touch?.pinch || t.length !== 2) return;
    e.preventDefault();
    setZoom(touch.zoom * (gap(t) / touch.pinch), (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2);
  }, { passive: false });
  scroll.addEventListener('touchend', (e) => {
    if (!touch || e.touches.length) return;
    const { x, y, pinch } = touch;
    touch = null;
    if (pinch) return;
    const end = e.changedTouches[0];
    const dx = end.clientX - x;
    const dy = end.clientY - y;
    if (Math.hypot(dx, dy) < 10) {
      const now = Date.now();
      if (now - lastTap < 300 && e.target.closest('.vf-page')) {
        lastTap = 0;
        e.preventDefault();
        setZoom(zoom > 1 ? 1 : 2.2, end.clientX, end.clientY);
      } else lastTap = now;
    } else if (zoom === 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
  });

  // Girar el móvil o cambiar la ventana: se rehacen las vueltas en la misma página.
  new ResizeObserver(() => {
    if (!dialog.open || !flyer || flyer.embed) return;
    const page = currentPage();
    const before = views.length;
    views = buildViews();
    if (views.length !== before) { at = viewOf(page); render(); } else layout();
  }).observe(stage);

  sync();
}
