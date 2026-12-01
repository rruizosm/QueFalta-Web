# Auditoría de rendimiento de quefalta.es

Fecha: 1 de diciembre de 2026 · Medido sobre producción (`ce93fda`), contrastado con el árbol local sin commitear.

## Resumen

El servidor va bien. Los problemas están en lo que pasa en el navegador, sobre todo en móvil:
4 de las 8 páginas medidas superan los 2,5 s de LCP y 2 superan 0,1 de CLS por culpa de las fuentes
(una tercera, por el hueco del anuncio).

## Método y límites

- Chrome en modo headless, contra producción, caché desactivada.
- Móvil: 390×844, CPU ×4, red 1,6 Mbps y 150 ms; mediana de 3 pasadas. Escritorio: 1920×1080 sin limitar, 1 pasada.
- Dos escenarios: «con terceros» (aviso de cookies de Google y Analytics) y «sin terceros».
- **AdSense no está medido**: las peticiones de anuncios se bloquearon o no llegaron a cargar, para no generar
  impresiones falsas. Con anuncios, el peso y el bloqueo reales serán mayores.
- Son datos de laboratorio. No hay datos de usuarios reales (CrUX): la API de PageSpeed tenía la cuota agotada.
  Conviene mirar «Métricas web principales» en Search Console.
- No se mide INP. El TBT es solo un indicio.

## Servidor y entrega: correcto

- TTFB desde caché de CloudFront: 85–150 ms.
- HTTP/2, Brotli y `/_astro/*` con caché de un año `immutable`.
- JS propio pequeño. El de terceros pesa más.
- En escritorio, LCP entre 0,4 y 1,3 s.

## Resultados en móvil

Objetivos: LCP ≤ 2,5 s · CLS ≤ 0,1 · TBT ≤ 200 ms.

| Página | LCP | CLS | TBT | Peso | LCP sin terceros | TBT sin terceros |
|---|---|---|---|---|---|---|
| `/` | 1,1 s | 0,03 | 134 ms | 1,78 MB | 0,8 s | 0 ms |
| `/como-funciona/` | **4,2 s** | 0,02 | 121 ms | 1,87 MB | **4,2 s** | 154 ms |
| `/buscar/` | **3,6 s** | 0,02 | **369 ms** | 1,01 MB | 1,1 s | 10 ms |
| `/supermercados/mercadona/` | **4,1 s** | **0,13** | **610 ms** | 1,20 MB | **3,8 s** | 137 ms |
| `/supermercados/mercadona/bajadas/` | 0,8 s | **0,23** | **424 ms** | 1,16 MB | 0,8 s | 11 ms |
| `/supermercados/mercadona/marca-blanca/` | 1,3 s | 0,00 | **697 ms** | 0,94 MB | 1,2 s | 28 ms |
| `/precios/agua-mineral/` | 1,0 s | **0,23** | **541 ms** | 2,06 MB | 0,9 s | 102 ms |
| `/productos/a/` | **3,7 s** | 0,02 | **1.035 ms** | 0,92 MB | 0,9 s | 194 ms |

## Hallazgos, por prioridad

### 1. Logo y favicon pesan 470 KB en cada página (esfuerzo: mínimo)

| Fichero | Ahora | Uso | Optimizado (prueba) |
|---|---|---|---|
| `public/quefalta-logo-blue.png` (552×458) | 279 KB | se pinta a 30×30 | 4 KB (WebP 96 px) |
| `public/favicon.png` (512×512) | 190 KB | icono de pestaña | 3 KB (PNG 48 px) |

Es entre el 23 % y el 51 % del peso medido (en `/productos/a/`, 470 de 920 KB).
Arreglo: ficheros nuevos pequeños para `SiteNav.astro`, `SiteFooter.astro` y el `<link rel="icon">`;
el grande puede quedarse para el JSON-LD.

Otras imágenes:

- `public/stores/*` (21 logos): 615 KB → unos 57 KB en WebP a 128 px.
- `devices/iphone-17-black-portrait.png`: 429 KB → unos 14 KB en WebP a 700 px (revisar calidad a ojo).

### 2. Salto de 0,13 en el catálogo de cada súper (esfuerzo: bajo)

El HTML reserva 250 px para el anuncio y, al hidratar, React añade `is-compact` y lo baja a 100 px en móvil:
todo el contenido sube 140 px. Está en `AdWide` (`AdInFeed.jsx`) y sigue en local.

Arreglo: decidir el alto con CSS (`@media (max-width: 640px)`) sobre una clase presente desde el HTML.
Afecta a las páginas de súper en castellano y catalán.

### 3. Salto de 0,23 en bajadas y precios por las fuentes (esfuerzo: medio)

Comprobado: al bloquear las fuentes web, el CLS pasa de 0,229 y 0,227 a **0**.

Arreglo:

- Alojar las fuentes en la web, con `preload` de las del primer pantallazo.
- Fuente de reserva con métricas ajustadas (`size-adjust`, `ascent-override`).
- Recortar variantes. Newsreader sola descarga 144 KB en la portada y en `/como-funciona/`.
- **El árbol local añade Outfit a todas las páginas** (`Layout.astro`). Cargarla solo donde se use.

Alojarlas quita además la hoja de estilos externa que bloquea el primer pintado.

### 4. `/como-funciona/`: LCP de 4,2 s por la animación de entrada (esfuerzo: mínimo)

El texto principal va dentro de `<Reveal>`: nace con `opacity: 0` y no se ve hasta que React hidrata.
Pasa igual sin terceros, y sigue en local (`Landing.jsx`).

Arreglo: sin `Reveal` en el bloque de cabecera. Es esperable acercarse a 1 s (no probado).

### 5. Catálogo de súper: LCP de 3,8 s sin terceros (esfuerzo: medio)

El elemento principal es una foto de producto que solo se pide después de HTML → JavaScript → consulta a la base
de datos → imagen. `StoreCatalog` ya admite `initialItems` (se usa en las páginas de categoría en local), pero
`/supermercados/[store].astro` no se lo pasa.

Arreglo: incluir los primeros productos en el HTML y dar prioridad a sus primeras fotos.

### 6. El aviso de cookies de Google es el mayor coste en móvil (decisión tuya)

En la primera visita sin decisión:

- Su texto pasa a ser el LCP: `/buscar/` 1,1 → 3,6 s; `/productos/a/` 0,9 → 3,7 s.
- Añade unos 5.000 elementos a la página (170 → 5.247 en `/buscar/`).
- El TBT de `/productos/a/` sube de 194 a 1.035 ms (incluye Analytics).

Opción: en AdSense → Privacidad y mensajes, reducir la lista de partners publicitarios. La hipótesis es que esa
lista genera la mayoría de los elementos; hay que volver a medir. Puede afectar a los ingresos.
Analytics añade 179 KB y el aviso, 155 KB.

### 7. Páginas muy grandes

- `/marca-blanca/` de Mercadona: 411 KB de HTML y 8.100 elementos sin terceros. En local son 557 KB.
- `/productos/a/`: 2.900 elementos.
- `/supermercados/` pasa de 41 KB en producción a 140 KB en local.

Opciones: paginar o plegar por categorías; como paliativo, `content-visibility: auto` en los bloques bajos.

### 8. Fotos de otras cadenas sin optimizar

En `/precios/agua-mineral/`, una sola foto de bonÀrea pesa 1,5 MB (escritorio) y otras de Dia, Caprabo y Eroski,
120–195 KB. Van con carga diferida. Mirar si cada cadena ofrece un tamaño menor.

### 9. Imágenes propias sin caché en el navegador

`/stores/*`, `/devices/*` y los logos van con `max-age=0`: se revalidan en cada visita.
Añadir en `customHttp.yml` una caché de días o semanas (cambiando el nombre del fichero cuando cambie la imagen).

## Aviso sobre el próximo despliegue

La compilación local (`dist/`) tiene **90.536 ficheros y 3,6 GB**. El máximo de Amplify por compilación es
**5 GB** y no se puede ampliar; el tiempo de compilación por defecto es de 30 minutos (ampliable a 120 con
`_BUILD_TIMEOUT`). No he medido cuánto tarda en Amplify.

En una muestra de 40 fichas de Mercadona (49 KB de media):

| Parte | Peso por ficha |
|---|---|
| Scripts en línea | 11,8 KB |
| Menús (`<nav>`) | 8,8 KB |
| JSON-LD | 4,0 KB |
| Pie | 2,7 KB |
| SVG | 2,6 KB |

Sacar los scripts en línea comunes a ficheros externos podría ahorrar del orden de 1 GB si la proporción se
mantiene en todo el sitio (extrapolación). El script de consentimiento debe seguir ejecutándose antes que las
etiquetas de Google.

Fuentes: [cuotas de Amplify Hosting](https://docs.aws.amazon.com/general/latest/gr/amplify.html).

## Arreglos aplicados en local (1-12-2026, sin commit)

Hechos los hallazgos 1, 2 y 4.

- Imágenes: `quefalta-logo-blue-96.webp` (nuevo, 5 KB) en cabecera y pie; `favicon.png` a 96 px (3 KB);
  `iphone-17-black-portrait.webp` (nuevo, 30 KB); los 21 logos de `public/stores/` reescritos con el mismo nombre
  (615 → 85 KB aprox.; Condis conserva sus colores y casi su peso).
- `AdWide`: `is-compact` va ya en el HTML.
- `Landing.jsx`: la cabecera ya no usa `Reveal` (desaparece su animación de entrada).

Medición «antes / después» en una copia recortada (solo esas páginas), servida en local, sin terceros y con
móvil simulado; mediana de 3. Las cifras no son comparables con las de producción de arriba.

| Página | LCP | CLS | Peso |
|---|---|---|---|
| `/como-funciona/` | 4,6 → **1,4 s** | 0,00 → **0,10** | 1.503 → 432 KB |
| Cabecera de página de súper (réplica con la franja de anuncio) | 0,69 → 0,68 s | 0,13 → **0,01** | 602 → 142 KB |

El nuevo salto de `/como-funciona/` sale del cambio de fuente (sin fuentes web es 0): antes no contaba porque el
texto era invisible. Se resuelve con el hallazgo 3.

No se compiló el sitio completo (escribe en `web_slugs` de producción).

## Orden propuesto

1. Logo, favicon e imágenes (1).
2. Hueco del anuncio (2) y animación de cabecera (4).
3. Fuentes (3).
4. Tamaño de la compilación, antes de publicar el árbol local.
5. Productos en el HTML del catálogo (5).
6. Decidir sobre el aviso de cookies (6) y volver a medir.
