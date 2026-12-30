// fetch para compilar contra la web publicada. Cloudflare limita las rutas del
// catálogo a 20 peticiones cada 10 s por IP y responde 429 (regla «Protección
// catálogo QuéFalta»): se espera lo que diga Retry-After y se vuelve a pedir.
const esperar = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export async function fetchReintentos(url, { intentos = 5, pedir = fetch, dormir = esperar } = {}) {
  for (let n = 1; ; n += 1) {
    let res = null;
    try {
      res = await pedir(url);
      if (res.status !== 429 && res.status < 500) return res;
    } catch (error) {
      if (n >= intentos) throw error;
    }
    if (n >= intentos) return res;
    await res?.body?.cancel?.();
    const aviso = Number(res?.headers.get('retry-after'));
    const seg = aviso > 0 ? Math.min(aviso, 60) : 10;
    // Un 429 espera el bloqueo entero y un poco más; un fallo suelto, menos.
    await dormir(res?.status === 429 ? seg * 1000 + 500 * n : 1500 * n);
  }
}
