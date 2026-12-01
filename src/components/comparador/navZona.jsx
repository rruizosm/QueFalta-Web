import { createRoot } from 'react-dom/client';
import PostalModal, { readCp, saveCp } from './PostalModal.jsx';
import { LangProvider } from './i18n.jsx';
import cssUrl from '../../styles/comparador.css?url';

// Modal del código postal abierto desde el botón del navbar (SiteNav), que está
// en todas las páginas. Se descarga solo al pulsarlo.

/** Carga los estilos del comparador si la página no los trae ya. */
function ensureStyles() {
  const probe = document.createElement('div');
  probe.className = 'cmp-modal-root';
  document.body.append(probe);
  const loaded = getComputedStyle(probe).position === 'fixed';
  probe.remove();
  if (loaded) return Promise.resolve();
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = cssUrl;
    link.onload = resolve;
    link.onerror = resolve;
    document.head.append(link);
  });
}

let open = false;

export async function openZoneModal(lang = 'es') {
  if (open) return;
  open = true;
  await ensureStyles();
  const opener = document.activeElement;
  const host = document.createElement('div');
  host.className = 'cmp';
  document.body.append(host);
  document.documentElement.classList.add('cmp-locked');
  const root = createRoot(host);
  const close = () => {
    root.unmount();
    host.remove();
    document.documentElement.classList.remove('cmp-locked');
    open = false;
    opener?.focus?.({ preventScroll: true });
  };
  root.render(
    <LangProvider lang={lang}>
      <PostalModal initial={readCp()} canClose onSave={(cp) => { close(); saveCp(cp); }} onClose={close} />
    </LangProvider>,
  );
}
