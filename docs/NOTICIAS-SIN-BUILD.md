# Publicar noticias sin el build completo

La sección `/noticias/` se compila y se publica sola, en unos 2 minutos, sin
pasar por el build de Amplify (unos 15 minutos y 97.000 ficheros). Se sirve
desde un Worker de Cloudflare en la ruta `quefalta.es/noticias*`. El resto de
la web sigue en Amplify, igual que antes.

## Cómo funciona

| Pieza | Qué hace |
|---|---|
| `astro.noticias.config.mjs` | Configuración de Astro que solo compila `src-noticias/` y deja el resultado en `dist-noticias/`. El CSS y el JS van a `/noticias/_astro/`. |
| `src-noticias/pages/noticias/**` | Envoltorios de una línea que importan las páginas reales de `src/pages/noticias/`. **Las plantillas se editan en `src/`, como siempre.** |
| `scripts/build-noticias.mjs` | Lanza `astro build`, copia `public/noticias/img/`, escribe `_headers` (las cabeceras de `customHttp.yml`) y genera `/noticias/sitemap-noticias.xml`. |
| `worker-noticias/index.js` + `wrangler.jsonc` | Worker que sirve `dist-noticias/`. Redirige `/x` a `/x/` con un 301. Lo que no está en la mini-web lo pide a Amplify. |
| `QF_FICHAS_URL` | Al compilar, los enlaces a fichas se calculan con las fichas **publicadas** (`/datos/fichas/<súper>.json` de la web en línea), no con Supabase. Es más rápido y no enlaza fichas que Amplify todavía no ha generado. |

El build de Amplify **sigue generando** `/noticias/`, como copia de respaldo:
si se quita la ruta del Worker en Cloudflare, Amplify vuelve a servirla tal
cual estaba.

## Publicar una noticia

1. Escribe el `.mdx` en `src/content/economia/` y añade la entrada en `NOTICIAS` de `src/data/blog.js`, como siempre.
2. `npm run noticias:publicar`. Compila (con el `.env` local, porque tira de Supabase) y despliega el Worker en unos 2 minutos.
3. Commit con **`[skip-cd]`** en el mensaje, por ejemplo `Publica tres noticias del 9 de diciembre [skip-cd]`. Amplify no lanza ningún build para ese commit. Úsalo **solo** si el commit no lleva más cambios de la web.

El Worker no pasa por la caché de Cloudflare, así que no hace falta purgar.

## Lo que se actualiza en el siguiente build normal de Amplify

- Los enlaces a noticias desde fuera de `/noticias/`, por ejemplo los de `/precios/<producto>/`.
- `sitemap-index.xml`. Las noticias nuevas ya van en `/noticias/sitemap-noticias.xml`, que anuncia `robots.txt`.

## Vista previa y pruebas

- En local: `npx wrangler@4 dev` (o el preview «noticias-worker»), en http://localhost:8787/noticias/.
- En Cloudflare sin tocar quefalta.es: `npm run noticias:preview`, en `quefalta-noticias.<cuenta>.workers.dev/noticias/`.

## Puesta en marcha (una sola vez)

1. `npx wrangler@4 login` (abre el navegador para autorizar a Wrangler en la cuenta de Cloudflare).
2. `npm run noticias:preview` y revisar la URL de workers.dev.
3. `npm run noticias:publicar`: crea el Worker `quefalta-noticias-produccion` con la ruta `quefalta.es/noticias*`.
4. Comprobar `https://quefalta.es/noticias/`: la respuesta no debe llevar la cabecera `x-amz-cf-id` de Amplify.

**Marcha atrás:** en Cloudflare → Workers → quefalta-noticias-produccion → Settings → Domains & Routes, borrar la ruta. Amplify vuelve a servir `/noticias/` al momento.

## Coste

Plan gratuito de Workers: 100.000 peticiones al día. Como `run_worker_first` está activo, cuenta cada petición a `/noticias*`, también las de CSS e imágenes. Si algún día se acercara al límite, se pasa a `run_worker_first: ["!/noticias/_astro/*", "!/noticias/img/*"]`.
