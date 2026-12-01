# Plan de mejora de la estructura de quefalta.es

*Creado el 27-11-2026. Diagnóstico completo y pruebas en [ESTRUCTURA-WEB.md](ESTRUCTURA-WEB.md); por qué importa frente a la competencia en [COMPETENCIA-RADARSUPER.md](COMPETENCIA-RADARSUPER.md).*

**Objetivo**: que cada producto, categoría, oferta y, más adelante, cada tienda cuelgue de su cadena con una URL estable. Además, que Google llegue a todo siguiendo enlaces reales en el HTML, no solo por el sitemap. Sobre esa base se montan después las páginas de tiendas, festivos y rankings locales.

**Regla para todas las fases**: lo que tiene que ver Google (enlaces, precios, migas) va en el HTML compilado, nunca solo en una isla React.

---

## Estado

| Fase | Qué | Estado | Riesgo |
|---|---|---|---|
| 0 | Desbloquear `?p=` en robots.txt | ✅ Hecho (ce93fda, 27-11) | Bajo |
| 1 | Enlaces internos a fichas limpias + migas + sitemap | 🟨 Hecho en local (27-11), sin commit; falta `lastmod` | Bajo |
| 2 | Páginas de categoría + catálogo en el HTML + menú | 🟨 Hecho en local (27-11), sin commit; faltan las novedades por cadena | Bajo-medio |
| 3 | Migrar las fichas a `/supermercados/<cadena>/p/<slug>/` | 🟨 Hecho en local (27-11), sin commit; los slugs ya están en Supabase | **Medio-alto** |
| 4 | Catalán al mismo nivel que el castellano | ⬜ Pendiente | Bajo |
| 5 | Secciones nuevas: tiendas, festivos, rankings | ⬜ Pendiente | Medio |
| 6 | Limpieza: nombres de sección y 404 | ⬜ Pendiente | Bajo |

Las fases 1 y 2 no cambian ninguna URL existente, así que se pueden publicar por partes. La 3 es un único despliegue grande. La excepción de calendario son las páginas de festivos de diciembre (§Fase 5): pueden salir en paralelo a la fase 1, porque son transversales y ya nacen con su URL definitiva.

---

## Fase 0: desbloquear `?p=` ✅

- [x] Quitar `Disallow: /producto/?p=` y `Disallow: /ca/producte/?p=` de `public/robots.txt`.
- [x] Commit `ce93fda` y push a `main`.
- [ ] Comprobar en vivo que `https://quefalta.es/robots.txt` ya no lleva los `Disallow`. El 27-11 seguía el antiguo (la build de Amplify no había salido): revisar la consola de Amplify.

**Qué esperar en Search Console**: baja «Bloqueada por robots.txt» y sube «Excluida por la etiqueta noindex». Es lo que tiene que pasar: **no validar esa fila**. La fase 1 hace que esos rastreos dejen de ser necesarios.

---

## Fase 1: que los enlaces lleguen a las fichas

**Problema**: las tarjetas del catálogo, ofertas y bajadas, el ranking del comparador y los «parecidos» de la ficha enlazan a `/producto/?p=…` aunque el producto tenga ficha generada. Las fichas se descubren solo por el sitemap y no reciben autoridad interna.

### 1.1 Lista de fichas generadas por cadena
- [x] Al compilar, escribir `/datos/fichas/<cadena>.json` (`src/pages/datos/fichas/[store].json.js`; `_data` no vale porque Astro ignora las carpetas con `_`) con los IDs que tienen página propia. Salen de `loadProductPages()` y `loadOwnBrandPages()` en `src/lib/productoSeo.js`. Se puede servir como endpoint estático, igual que `supermercados/[store]/ofertas/datos.json.js`.
- [x] Hay que medir el tamaño. **Medido**: 345 KB en total, Carrefour 95 KB y Mercadona 13 KB, sin comprimir. Calculo unos 60 KB para Carrefour y unos 15 KB para Mercadona. Si pesa demasiado, se usa un formato compacto (IDs separados por saltos de línea).

### 1.2 Un único generador de enlaces
- [x] `productLink(store, id, lang)` en `src/lib/productoApi.js:65` devuelve `productPath()` cuando el ID está en la lista y `?p=` solo cuando no lo está.
- [x] Las islas cargan la lista de su cadena una sola vez, con caché en memoria. Hay que adaptar:
  - `src/components/comparador/ui.jsx:77`: tarjetas.
  - `CompareAside.jsx:126`: ranking.
  - `ProductPage.jsx:94` y `:141`: parecidos y «mismo producto».
- [x] En las páginas compiladas, los enlaces se resuelven al compilar, sin JS: cada página pasa a su isla la lista `generated` de lo que pinta (`lib/fichas.js`).
- [x] Quitar el `fetch HEAD` + `location.replace`. Ahora la página base consulta el JSON y redirige si la ficha existe (sirve para enlaces viejos y marcadores) de `ProductPage.jsx:203`. De paso desaparece el parpadeo del anuncio.

### 1.3 Productos en el HTML de ofertas y bajadas
- [x] Ya lo hacían (60 productos + destacados). Ahora enlazan a la ficha limpia. `OfertasPage.astro` y `BajadasPage.astro` compilan la primera página de productos (nombre, precio, enlace) en HTML. `OffersBrowser.jsx` sigue encima para filtrar y paginar, partiendo de esos mismos datos.
- [ ] Paginación con enlaces reales (`?pagina=2` o `/ofertas/2/`) si hace falta para que se enlacen todos los productos.

### 1.4 `/precios/<básico>/` enlaza a fichas
- [x] En `src/pages/precios/[slug].astro`, cada producto comparado enlaza a su ficha cuando la tiene, no a `/buscar/?q=`.

### 1.5 Migas de pan únicas
- [x] En la ficha, `lib/migas.js` da las migas a la página (JSON-LD) y a la isla (lo visible). En el resto, cada plantilla ya pintaba ambas desde el mismo array. `check-seo` comprueba que coincidan en todas. *(Se descartó un componente `Breadcrumbs.astro`.)* Un componente `Breadcrumbs.astro` que pinte lo visible **y** el `BreadcrumbList` desde el mismo array. Así no pueden volver a diferir.
- [x] Raíz «Inicio» en todas las páginas. Se cambia «Comparador» en la ficha, marca blanca y `/productos/`.
- [x] Ficha: `Inicio › Supermercados › <Cadena> › [Marca blanca] › <Producto>`. La categoría entra en la fase 2, cuando tenga página (Google pide que cada miga intermedia tenga URL).

### 1.6 Sitemap dividido y con fechas
- [x] `chunks` de `@astrojs/sitemap` → `sitemap-fichas-<súper>-0.xml` + `sitemap-pages-0.xml`. Cambiar `@astrojs/sitemap` por un generador propio (`src/pages/sitemap-*.xml.js`) o configurar `chunks` para tener:
  - `sitemap-paginas.xml`: home, supermercados, precios, ofertas, bajadas y marca blanca.
  - `sitemap-fichas-<cadena>.xml`: uno por cadena.
- [ ] **Pendiente**: `lastmod` con la fecha del último sync de cada cadena (de `synced_at`). En las páginas fijas, la fecha del commit.
- [ ] Dar de alta los sitemaps nuevos en Search Console.

### 1.7 Control automático
- [x] `scripts/check-seo.mjs` (verde el 27-11: 22.566 URLs en 19 sitemaps, 22.360 fichas):
  - Falla si una página del sitemap enlaza a `?p=` de un producto que tiene ficha generada.
  - Falla si el `BreadcrumbList` no coincide con las migas visibles.
  - Comprueba que existe un sitemap por cadena.

**Criterio de hecho**:
- `/supermercados/carrefour/ofertas/` enlaza en su HTML a fichas limpias, con 0 `?p=` hacia fichas que existen.
- La ficha `/producto/mercadona/4241/` no tiene ningún `?p=` hacia fichas generadas.
- `check-seo` pasa.

**Cómo medirlo**: informe de enlaces internos de Search Console (las fichas deben aparecer como destino) y las fichas «descubiertas» frente a las «enviadas en sitemap», a 2–4 semanas vista.

---

## Fase 2: categorías y catálogo visibles

**Problema**: `/supermercados/<cadena>/` carga los productos en el navegador y las categorías son `?cat=` con `pushState`. Búsquedas como «yogures mercadona» o «cervezas lidl» no tienen página a la que llegar.

### 2.1 Páginas de categoría
- [x] `src/pages/supermercados/[store]/[categoria]/[...pagina].astro` + `src/lib/categoriasSeo.js`. **Nivel**: el primero de la cadena; si sus categorías tienen de media más de 400 productos («Frescos», «Alimentación»), se baja a las subcategorías (17 de 21 cadenas). Resultado: 2.887 páginas (Mercadona 26, Carrefour 89, Bonpreu 114…).
- [x] Número real medido: ver el punto anterior.
- [x] Slug normalizado: minúsculas, sin tildes, con guiones. ⚠️ Aún sin tabla de equivalencias: si la cadena renombra una categoría, cambia la URL. Se resolverá con el mismo registro de slugs que las fichas (fase 3).
- [x] Comprobar que ningún slug de categoría choca con las subpáginas reservadas: `ofertas`, `bajadas`, `marca-blanca`, `novedades`, `tiendas`, `p`.
- [x] Contenido en el HTML (96 productos por página):
  - H1 «<Categoría> de <Cadena>» y una entradilla con datos: número de productos, el más barato por kilo o litro y cuántos en oferta.
  - Lista de productos con nombre, formato, precio, precio por unidad y enlace (a la ficha si la tiene; si no, a `?p=`).
  - Paginación con enlaces reales (48 por página).
  - Enlaces a las categorías hermanas.
  - Migas `Inicio › Supermercados › <Cadena> › <Categoría>`.
- [x] `noindex` en las categorías con menos de 12 productos.
- [x] Título de ejemplo: «Yogures de Mercadona: 84 productos con precio (noviembre 2026) | QuéFalta».

### 2.2 Catálogo de cadena con enlaces reales
- [x] `/supermercados/<cadena>/` pinta en el HTML el árbol de categorías como enlaces (agrupadas bajo su categoría padre cuando las páginas son subcategorías).
- [x] (27-11, a petición del usuario) Elegir una categoría en el catálogo interactivo **abre su página**: el lateral pinta enlaces `<a>` (`categoryLinks()` → prop `categoryPages`). Los `?cat=<id>` antiguos redirigen a la página. Solo quedan con `?cat=` las categorías sin página (de campaña, como «Navidad») y el filtro de ofertas. En cadenas con subcategorías como páginas, la categoría padre tiene su propia página («Frescos de Carrefour», `CategoryHub.astro`). Antes: En `StoreCatalog.jsx:48`, elegir una categoría **navega** a su página en vez de añadir `?cat=` con `pushState`. Las URLs viejas con `?cat=` se redirigen en el navegador a la página de categoría (Comparador.jsx ya lo hace con `/?super=`).
- [x] Las migas de la ficha enlazan a su categoría (o, si no la tiene, al listado de marca blanca).

### Bajadas por categoría de todas las cadenas con historial (27-11, en local)
- Páginas `/supermercados/<cadena>/bajadas/<categoria>/` y las subcategorías que ya tienen página en el catálogo, reutilizando su jerarquía y sus slugs en las 20 cadenas con historial de bajadas. Se generan también las páginas padre de las cadenas con categorías amplias, agrupando los productos sin duplicarlos. Solo se generan si tienen al menos una bajada dentro de la ventana habitual de 7 días.
- Equivalentes en `/ca/supermercats/<cadena>/baixades/`, con hreflang recíproco. Las cadenas sin traducción de categorías conservan los nombres y slugs originales. El lateral enlaza a las páginas; cada sección incluye todos sus productos en HTML, sus precios anteriores y sus migas.
- Comprobaciones: `node scripts/check-bajadas-categorias.mjs` (rutas ES/CA de las 20 cadenas, padres, ausencia de duplicados y categorías vacías), compilación de plantillas y renderizado React con 65 productos. Pendiente de comprobar en navegador/build completo; el servidor de desarrollo no llegó a escuchar durante la verificación.

### Ofertas por categoría (27-11, en local)
- Extendido a las 16 cadenas de `OFFER_PAGES`: `/supermercados/<cadena>/ofertas/<categoria>/`, con las subcategorías que tengan página en el catálogo y los padres que las agrupan. Solo se generan secciones con promociones.
- Versiones `/ca/supermercats/<cadena>/ofertes/<categoria>/`, enlaces desde el lateral, migas e idiomas recíprocos. Las categorías sin traducción conservan el nombre y slug originales.
- Cada página incluye todos sus productos en el HTML y mantiene los filtros por tipo de oferta, calculados sobre esa categoría (también promociones sin precio anterior).
- Verificación: `node scripts/check-ofertas-categorias.mjs` prueba agrupación y rutas reales con cargas controladas, sin acceso a Supabase. Compilación de las tres plantillas y renderizado React ES/CA para las 16 cadenas, con 65 productos y promociones mixtas. Pendiente de build completo y revisión en navegador.

### Árbol de categorías en ofertas y bajadas (27-11, en local)
- El lateral y el cajón móvil muestran categorías y subcategorías anidadas, con las mismas clases de sangría del catálogo. Cada rama se puede plegar con un botón independiente del enlace a su página.
- La relación se toma de `parentSlug`, también cuando la URL del hijo no incluye la del padre. Se conserva el nombre propio de cada subcategoría, sin repetir «Padre › Hijo» como otra categoría principal.
- Verificación: `node scripts/check-categorias-nav.mjs` (tres niveles, orden, enlaces únicos, selección y controles de plegado en el HTML ES/CA de ofertas y bajadas).

### 2.3 Novedades de cada cadena
- [ ] **Pendiente**: `/supermercados/<cadena>/novedades/` con los productos nuevos de la semana (`catalog_first_seen`), siguiendo el modelo de `bajadas`.

### 2.4 Menú principal
- [x] `src/components/SiteNav.astro`: Comparador · Supermercados · Precios · Cómo funciona · Novedades. «Ofertas» espera a tener una página que las reúna; `/app/` espera a la fase 6.
- [x] «Preguntas» y «Apoyar» pasan al pie de página (ya estaban en él).
- [ ] «Ofertas» lleva a un listado de las cadenas con ofertas o a la del súper de la zona.

**Criterio de hecho**:
- Cada producto de cada cadena es alcanzable con enlaces HTML desde `/supermercados/<cadena>/` en un máximo de 3 clics (catálogo → categoría → página N → ficha).
- Las categorías están en el sitemap y `check-seo` pasa.

**Coste medido (27-11)**: 25.453 URLs en el sitemap; build de 3 min 47 s → 5 min 27 s; `dist` 1,3 GB. **Coste a vigilar**: tiempo de compilación y tamaño de `dist`, que ya va por 4–6 min y 1,1 GB. Hay que medir antes y después. Si se dispara, adelantar la decisión de un build aparte o de SSR (ver Fase 5).

---

## Fase 3: migrar las fichas al silo de cada cadena (necesita tu OK)

**Objetivo**: `/producto/mercadona/4241/` → `/supermercados/mercadona/p/4241/`. Que la ficha cuelgue de su cadena y que el slug sea el mismo en toda la web (`bonpreu`, no `esclat`).

### Registro de URLs (hecho el 27-11)
- [x] Tabla `public.web_slugs` (kind, store, ref_id → slug) + función `assign_web_slugs(kind, store, ids[])` **aplicadas en Supabase**. SQL en `docs/sql/web_slugs.sql`. El slug sale del nombre guardado en la tabla de la cadena, más el formato si el nombre no lo lleva; si choca, -2, -3… Es inmutable una vez asignado. Ejecutable por `anon`, porque la compilación solo tiene esa clave (aviso del linter aceptado a propósito). Probado en una transacción deshecha: aún no hay ninguna fila.

### Antes de empezar
- [ ] Tu decisión sobre la forma: `/p/<id>/` (recomendado, una regla de redirección con comodines) o `/<nombre>-<id>/` (habría que mantener 22.000 redirecciones explícitas; hay que confirmar si Amplify lo admite).
- [ ] Las fases 1 y 2 publicadas y estables, para no mezclar efectos al medir.
- [ ] Guardar una línea base de Search Console: clics e impresiones de `/producto/` de los últimos 28 días, por cadena.

### Hecho el 27-11 (en local, sin commit)
- Ficha en `src/pages/supermercados/[store]/p/[slug].astro`. `productPath()` da `/supermercados/<cadena>/p/<slug>/` (slug de `lib/fichas.js`, cargado por `loadGeneratedIds()` vía `assign_web_slugs`). `/datos/fichas/<súper>.json` pasa a ser `{ id: slug }`.
- **22.365 slugs escritos en `web_slugs`** en la compilación local (unos 640 con -2, -3…). Ejemplo: `/supermercados/mercadona/p/aceite-de-oliva-0-4-hacendado-garrafa/`.
- Direcciones antiguas `/producto/<súper>/<id>/`: **una página de redirección por ficha** (meta refresh 0 + canónica + JS), fuera del sitemap, en `src/pages/producto/[store]/[id].astro`. Así no hace falta lista de redirecciones en Amplify. La página base `?p=` también salta a la URL nueva.
- Sitemap por cadena con la ruta nueva, sitemap de imágenes, `llms.txt` y `check-seo`. Este comprueba que JSON y sitemap coinciden, que ninguna página enlaza a la dirección antigua y que la antigua redirige.
- Build: 48.572 páginas (25.626 en el sitemap + 22.365 redirecciones), 5 min 18 s.
- ⚠️ Los productos SIN ficha propia (~210.000) siguen abriendo `/producto/?p=<cadena>/<id>` (página base, noindex).

### Cambios (en un solo despliegue)
- [ ] Mover `src/pages/producto/[store]/[id].astro` → `src/pages/supermercados/[store]/p/[id].astro`, con el slug de la cadena (`catalogSlug`).
- [ ] `productPath()`, `parseProductPath()`, la canónica, `og:url`, el JSON-LD `Product` y la regex `productImage()` de `astro.config.mjs` apuntando a la nueva ruta.
- [ ] Página base de la app (productos sin ficha): `/supermercados/<cadena>/p/?id=…` con `noindex`, o mantener `/producto/?p=` como vista de app. Hay que elegir una de las dos y usarla en todas partes.
- [ ] Redirecciones 301 en Amplify (consola → Rewrites and redirects, o `customHttp`/reglas del repo si se versionan), **antes** que la regla del 404:
  - `/producto/esclat/<id>/` → `/supermercados/bonpreu/p/<id>/`
  - `/producto/<store>/<id>/` → `/supermercados/<store>/p/<id>/`
  - `/producto/?p=…`: redirección en el navegador (ya lo hace `ProductPage.jsx`).
- [ ] Comprobar los IDs de bonÀrea con `~` y los IDs largos de Carrefour, Gadis y Alcampo (UUID).
- [ ] `check-seo`: falla si queda algún `href="/producto/<store>/<id>/"` en el HTML o en el sitemap.

### Después
- [ ] Probar con `curl -I` una muestra de cada cadena: cada URL vieja debe dar 301 → nueva y 200.
- [ ] Enviar los sitemaps nuevos y **mantener el viejo 4–6 semanas** para que Google recorra las 301.
- [ ] Vigilar cada semana los clics de las fichas por cadena frente a la línea base.

**Riesgo**: caída temporal de 2–6 semanas en las fichas que ya posicionan (sobre todo Mercadona, desde el 23-11). Cuanto antes se haga, menos tráfico hay en juego.

**Plan B**: si a las 6 semanas no se recupera, **no se revierte** (volver atrás duplicaría el daño). Primero hay que revisar que no haya cadenas de redirecciones ni canónicas viejas.

---

## Fase 4: catalán al mismo nivel — 🟨 Hecho en local (27-11), sin commit

**Problema**: no hay fichas en catalán, ni `/ca/` de precios, productos, marca blanca y categorías. El catálogo catalán no enlaza a ningún producto.

- [x] Fichas `/ca/supermercats/<cadena>/p/<slug>/` (mismo slug que en castellano), con `hreflang` es↔ca↔x-default recíproco. Solo para las 7 cadenas que publican el producto en catalán (`CATALAN_PRODUCTS`: Mercadona, Bonpreu/Esclat, bonÀrea, Sorli, Condis, Ametller, Plusfresc). Nombre, ingredientes… en catalán.
- [x] Categorías `/ca/supermercats/<cadena>/<categoria>/` (+ páginas de categoría padre), 872 páginas, con `hreflang` recíproco y enlazadas desde la página catalana de la cadena y desde el lateral de su catálogo.
- [x] Migas en catalán (incluida la categoría).
- [ ] Mercadona no publica los nombres de categoría en catalán: sus categorías `/ca/` salen con el nombre y el slug en castellano (el resto de la página, en catalán).
- [ ] Pendiente: las demás cadenas con presencia en Cataluña (Caprabo, Consum, Lidl) no publican producto en catalán → sin fichas `/ca/`. `marca-blanca` y `/preus/<bàsic>/` en catalán, sin hacer.
- [ ] Menú en catalán: sin cambios (ya existía).

**Medido (27-11)**: 53.595 páginas, 30.589 URLs en 20 sitemaps, build 5 min 19 s. `check-seo` comprueba las categorías en catalán (≥50) y el chunk `sitemap-fichas-ca`.

**Criterio de hecho**: cada página indexable en castellano de las cadenas catalanas tiene su par en catalán con `hreflang` recíproco, y `check-seo` lo comprueba.

---

## Fase 5: secciones nuevas sobre la estructura limpia

Detalle de contenido en [COMPETENCIA-RADARSUPER.md](COMPETENCIA-RADARSUPER.md). Aquí solo se fijan las URLs y lo que requiere de arquitectura.

| Sección | URL | Depende de |
|---|---|---|
| Festivos | `/supermercados-abiertos/<festivo>/` y `/ca/supermercats-oberts/<festiu>/` | Nada (puede salir ya) |
| Directorio de tiendas | `/supermercados/<cadena>/tiendas/<provincia>/<municipio>/<tienda>/` | Fases 1–3 + tabla `stores` |
| Supermercados de un municipio | `/supermercados-en/<provincia>/<municipio>/` *(nombre por decidir)* | Tabla `stores` |
| Rankings locales | `/supermercado-mas-barato/<ciudad>/` | Fase 1 (enlaces a fichas) |

- [ ] **Festivos de diciembre antes del 3-dic**: 6-dic, 8-dic, 24/25/26/31-dic, 1-ene y 6-ene, con Sant Esteve en catalán.
- [ ] Antes del directorio, decidir cómo compilar ~20.000 páginas de tiendas:
  - **Build aparte** (recomendado): se recompila solo cuando cambia `stores`, y los precios y el «abierto ahora» se refrescan por JSON.
  - **SSR con caché** en Amplify.
- [ ] Reservar ya los slugs: `tiendas` (y `botigues` en catalán) no puede usarse como slug de categoría.

---

## Fase 6: limpieza de nombres y errores

- [ ] `/novedades/` (historial de la app) → `/app/novedades/`, con 301.
- [ ] `/como-funciona/` → `/app/` (opcional, con 301; ojo con los enlaces de la App Store y Google Play).
- [ ] `/cocina/` («Productos para el hogar», Amazon) → `/hogar/`, con 301 y el equivalente en catalán.
- [ ] `/productos/<letra>/` → 301 a `/supermercados/` en cuanto existan las categorías (fase 2), y retirarlas del sitemap.
- [ ] 404 real en vez de 302 → `/404.html` (ahora mismo decidido no tocar). Revisarlo antes de la fase 5: las tiendas que cierran y los productos retirados necesitan 404 o 410 para salir del índice.
- [ ] Coherencia del texto: «Gratis y sin anuncios» → «La app es gratis y sin anuncios».

---

## Decisiones pendientes

| # | Decisión | Recomendación | Bloquea |
|---|---|---|---|
| 1 | ¿Migrar las fichas al silo? | Sí, después de las fases 1 y 2 | Fase 3 |
| 2 | Forma de la URL de ficha | ✅ **Decidido 27-11**: `/supermercados/<cadena>/p/<nombre-con-guiones>/`, SIN identificador. Choques → se añade el formato y después -2, -3… Slug guardado y estable aunque la cadena cambie el nombre | Fase 3 |
| 3 | Profundidad de categorías | Solo el primer nivel para empezar | Fase 2 |
| 4 | Página base para productos sin ficha | Mantener `?p=` con noindex, sin bloquear | Fase 3 |
| 5 | Build aparte o SSR para tiendas | Build aparte | Fase 5 |
| 6 | Fichas para productos de un solo súper (~210.000) | Aplazar hasta resolver el punto 5 | — |
