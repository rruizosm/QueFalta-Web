# Plan: folletos de supermercado en quefalta.es

Fecha: 1 de diciembre de 2026. Estado de partida, decisiones tomadas y fases de trabajo
para las páginas de folletos, con RadarSuper como referencia de competencia.

> **Actualización del 11-12-2026: visor de folletos.** El usuario pidió poder ver el folleto
> entero dentro de QuéFalta, como en Tiendeo. Las páginas se cargan desde el servidor de
> cada cadena y siguen sin alojarse en quefalta.es, pero ahora **sí se muestran**: sustituye a
> la regla 1 de §2 en las cadenas con `viewer: true` de `FLYER_STORES` (`src/lib/folletos.js`).
> Ponerlo en `false` devuelve esa cadena a fechas + enlace oficial.
> Cadenas con nuestro visor: Lidl, Bonpreu, HiperDino, Gadis, Ahorramás (sin fechas: solo van
> dibujadas en la portada) y El Jamón (páginas `Folleto/pages/N.jpg`, fechas de `Cabecera.html`).
> Hiperber: vista previa de Google Drive incrustada (el ID sale de `/ofertas-del-mes/`; fechas del
> nombre del archivo). Plusfresc y Froiz: solo PDF, la tarjeta lo abre en otra pestaña (la ficha
> de Plusfresc incrustada sale en blanco según el ancho). Con su visor oficial incrustado: Aldi, Sorli, Condis (sin leer
> nada al compilar, por su robots.txt, y por eso sin fechas ni portada) y Eroski (folletos por
> zona y tipo de tienda; fechas leídas del texto de la portada). Índice en
> `/supermercados/folletos/` y `/ca/supermercats/fullets/`. Visor: `src/lib/visorFolleto.js`,
> `src/styles/visor-folleto.css` y `src/components/folletos/`. Los datos de cada folleto salen
> de `/supermercados/<cadena>/folleto/datos.json`, que se genera al compilar.
> **15-12-2026:** Alcampo (API de Publitas, ediciones nacionales con portada, fechas y páginas en
> nuestro visor), Dia (página de folletos de la tienda 18071 de Madrid incrustada, sin fechas:
> Akamai bloquea la lectura), Carrefour (hipermercado de Alcobendas `0006`, en otra pestaña:
> incrustado sale en blanco por Cloudflare) y Consum (folleto en castellano más reciente de
> `/supermercados/`, en otra pestaña: X-Frame-Options DENY). BM no tiene folleto.
> **Retirados el mismo 15-12 a petición del usuario: Dia y Carrefour** (siguen sin folleto en QuéFalta).
> Estado: en local, sin commit.

---

## 1. Punto de partida

### Hecho (en local, sin commit ni publicar)

| Pieza | Archivo |
|---|---|
| Lectura de fechas y enlaces de Aldi y Lidl al compilar | `src/lib/folletos.js` |
| Plantilla de página | `src/components/folletos/FolletoPage.astro` + `src/styles/folletos.css` |
| Rutas | `src/pages/supermercados/[store]/folleto/` y `src/pages/ca/supermercats/[store]/fullet/` |
| Enlaces internos | catálogo (`[store].astro`, es y ca) y preguntas de `OfertasPage.astro` |
| Pruebas | `scripts/folletos.test.mjs` (7 pruebas) |
| Control SEO | bloque de folletos en `scripts/check-seo.mjs` |
| Recompilación los lunes 05:15 UTC | `MercaAppMobile/supabase/migrations/20261130120000_web_rebuild_weekly_flyers.sql` (sin aplicar) |

Compilación completa y `check-seo` correctos el 30-11-2026. `check-seo` necesita
`node --max-old-space-size=12288` con el tamaño actual de la web.

### Ya existía

- Bonpreu i Esclat: fechas del folleto quincenal en `src/lib/folleto.js`, usadas en los
  títulos de `/supermercados/bonpreu/` y `/ofertas/`.
- Páginas `/supermercados/<cadena>/ofertas/` y `/bajadas/` para 16 y 20 cadenas.

### Pendiente antes de publicar

1. Separar en un commit solo lo de folletos: `quefalta-web` tiene mucho trabajo ajeno
   sin commit, también en `[store].astro` y `OfertasPage.astro`. Compilar esa versión
   aislada antes del push.
2. Aplicar la migración del cron de los lunes.
3. Tras el primer despliegue, comprobar que Amplify puede leer aldi.es y lidl.es (que
   salen las fechas). Si no, ver §7.
4. Pedir indexación de las cuatro páginas en Search Console.

---

## 2. Reglas que no se rompen

1. **No alojar nada del folleto.** Ni PDF, ni imágenes de páginas, ni portada, ni el
   texto transcrito. Solo fechas y enlace a la web oficial. Los avisos legales de Aldi y
   Lidl prohíben reproducir con fines comerciales (decisión del usuario, 30-11-2026).
2. **Aviso legal de Lidl:** pide consentimiento incluso para enlazar. Riesgo asumido al
   publicar; si Lidl lo pide, se retira el enlace y la página queda con nuestras ofertas.
3. **Nuestras ofertas no son el folleto.** Se dice siempre «recogidas por QuéFalta» y que
   pueden no coincidir.
4. **Nunca romper la compilación** porque una cadena cambie su web: página sin fechas,
   con el enlace general y aviso en el log.
5. **Sin páginas puerta.** Una página por zona solo si la edición del folleto cambia de
   verdad y el contenido es distinto.
6. **Catalán** en todas las páginas, con `hreflang` recíproco.

---

## 3. Referencia: RadarSuper (análisis del 01-12-2026)

| Aspecto | RadarSuper | QuéFalta hoy |
|---|---|---|
| URLs de folletos en sitemap | 313 | 4 (sin publicar) |
| Palabras por página de cadena | 3.000–5.000 | ~300 |
| Cadenas | 15 + 7 catálogos no alimentarios | 2 (+ Bonpreu en ofertas) |
| Por provincia | 289 páginas, ~73 % de texto repetido entre provincias | No |
| Archivo por edición | `/folletos/aldi/23-de-noviembre-2026` | No |
| Por promoción | `/folletos/carrefour/3x2` (22.000 palabras) | No |
| Folleto alojado | Sí: PDF en su Supabase, páginas en imagen y texto transcrito | No (regla 1) |
| Datos estructurados | CollectionPage, Article (dateModified), FAQPage, BreadcrumbList | BreadcrumbList, FAQPage |
| Imagen social por página | Sí | No |
| Catalán | No | Sí |
| Cadenas catalanas | Bonpreu vacío; sin Condis, Caprabo, Consum ni Eroski | Datos de todas |
| Precio de Lidl | «Solo una parte pequeña del catálogo online» | Precio por tienda |

Sus títulos: «Folleto Lidl del 30 de noviembre al 13 de diciembre: catálogo», «Folletos y
ofertas Aldi esta semana · Catálogo y Bazar diciembre 2026». Su bloque más útil: «qué
empieza cada día» y «Próximo folleto: desde el 7 de diciembre».

Nuestras ventajas: precio por tienda y por zona, historial de precios de 20 cadenas,
comparación entre cadenas y catalán. Hay que convertirlas en contenido visible.

---

## 4. Fases

### Fase 1 — Publicar lo hecho y medir (prioridad inmediata)

- Lo pendiente de §1.
- Medir 4 semanas en Search Console: impresiones de «folleto lidl», «folleto aldi»,
  «folleto lidl esta semana», «catálogo aldi», y variantes con fechas.

### Fase 2 — Contenido de la página de cadena (Aldi y Lidl)

Objetivo: pasar de ~300 a 1.500–2.500 palabras útiles, todas generadas de datos.

1. **Todas las ofertas de la semana por sección**, no solo 12. Reutilizar `loadOfertas`
   y el mismo agrupado de `/ofertas/`; las primeras 60 en el HTML.
2. **«Qué empieza cada día»**: ofertas agrupadas por fecha de inicio. Requiere guardar la
   fecha de inicio de la promoción en el sync (Lidl la publica; Aldi, revisar).
3. **«¿Es buena oferta?»**: precio de las 4–8 semanas anteriores para los productos en
   oferta, con el historial de `price_changes`. Etiqueta «mínimo en 8 semanas» cuando
   corresponda.
4. **Comparación**: 5–10 productos del folleto con el mismo producto o equivalente en
   otras cadenas (EAN o marca blanca, como en `/precios/`).
5. **Bloque «Próximo folleto»** visible, con fecha y enlace, cuando ya esté publicado.
6. **Texto fijo por cadena** (en `src/data/supermercados.js`): cuándo sale el folleto,
   ediciones regionales, Lidl Plus, bazar del jueves/lunes. Sin relleno.
7. **Títulos**: con fechas; si no se leen, con mes y año («… diciembre 2026»).
8. **Datos estructurados**: añadir `CollectionPage` y `Article` con `dateModified`.
9. **Imagen social** propia por página (logo + fechas), generada al compilar.

### Fase 3 — Índice `/supermercados/folletos/` (y `/ca/supermercats/fullets/`)

- Todas las cadenas: si tiene folleto, cada cuánto sale, fechas vigentes y enlace a su
  página o a la web oficial.
- Explicar las que no tienen (Mercadona, bonÀrea, Ametller) y enlazar a sus ofertas y
  bajadas, sin inventar un «folleto Mercadona».
- Enlazado desde `/supermercados/`, el menú y cada página de cadena.

### Fase 4 — Más cadenas

Orden propuesto por facilidad y por hueco que deja RadarSuper:

| Cadena | Fuente de fechas | Frecuencia | Nota |
|---|---|---|---|
| Bonpreu i Esclat | `text_epub.xml` (ya leído) | Quincenal | Mover a `folletos.js` y crear `/folleto/` |
| Gadis | `gadis.es/folletos` (PDF y visor) | Semanal (Galicia) | Aviso legal restrictivo, ver memoria de tiendas Gadis |
| Froiz | `froiz.es/folleto/` (PDF) | Semanal + 14 días | Varios folletos: súper, híper, cash |
| Eroski | `eroski.es/ofertas/catalogos-y-folletos/<prov>/<mun>/` | Quincenal | Por provincia y formato de tienda |
| Consum | PDF en `consum.es/content/docs/<fecha>/folleto/` | Mensual | Leer la fecha de la carpeta |
| Condis | `folleto.condis.es` | Quincenal | Solo título («2Q noviembre»): deducir fechas |
| Caprabo | caprabo.com (403 desde fuera) | Quincenal | Probar desde Amplify |
| Dia | dia.es (403 desde fuera) | Semanal, por tienda | Probar desde Amplify |
| Carrefour | carrefour.es (403 desde fuera) | Por campaña | Probar desde Amplify |

Para cada una: lector en `folletos.js`, pruebas con HTML de ejemplo, revisar su aviso
legal y su robots.txt antes de leer.

### Fase 5 — Ediciones por zona (solo si son reales)

- Aldi: Península, Canarias y Baleares → hasta 3 páginas si las ofertas difieren.
- Lidl: ediciones por región (`region_id`); comprobar cuántas hay y si cambian las ofertas.
- Eroski y Dia: por provincia, solo donde haya edición distinta.
- Cada página con sus ofertas de zona (CP de referencia), sus tiendas del directorio y
  enlaces a provincias vecinas. `noindex` si el contenido coincide con la nacional.

### Fase 6 — Archivo de ediciones

- `/supermercados/<cadena>/folleto/<aaaa-mm-dd>/` por edición, con fechas y las ofertas
  que registró QuéFalta esa semana (snapshot guardado al compilar en una tabla o JSON).
- Nunca el texto ni las páginas del folleto.
- Enlazadas desde la página de cadena («Folletos anteriores») y en su propio sitemap.
- Necesita guardar histórico: hoy la web solo conoce la semana actual.

### Fase 7 — Páginas por tipo de promoción (opcional)

- `/supermercados/carrefour/ofertas/3x2/`, `2x1/`, «2ª unidad» para las cadenas con muchos
  productos de ese tipo. Ya tenemos el tipo de oferta (`kind`) en `/ofertas/`.
- Indexar solo con un mínimo de productos (p. ej. 20).

---

## 5. Medición

| Métrica | Dónde | Objetivo inicial |
|---|---|---|
| Impresiones «folleto <cadena>» | Search Console | Aparecer en top 20 en 4 semanas |
| Clics a la web oficial | Evento en el enlace del folleto | Saber si la página se usa |
| Clics a ofertas y catálogo | Analytics | >20 % de las visitas |
| Fechas leídas cada lunes | Log de compilación (`[folletos]`) | 100 % de las cadenas |

---

## 6. Riesgos

- **Cambio de web de una cadena**: la página sale sin fechas. Revisar el log de cada lunes
  y mantener las pruebas con HTML de ejemplo actualizado.
- **Bloqueo desde Amplify**: ver §7.
- **Reclamación de una cadena**: retirar el enlace y quedarse con las ofertas propias.
- **Tamaño de la compilación**: cada fase añade páginas; vigilar tiempo y memoria (hoy
  ~10 min y `check-seo` con 12 GB).
- **Contenido escaso**: `noindex` automático si una página queda con pocas ofertas.

---

## 7. Si Amplify no puede leer las webs de las cadenas

1. Leer las fechas desde el PC en una tarea de Windows (como los syncs de tiendas) y
   guardarlas en Supabase (`flyers`: cadena, edición, url, desde, hasta, leído_en).
2. La compilación lee esa tabla en lugar de las webs.
3. Ventaja añadida: guarda histórico, base para la fase 6.

---

## 8. Archivos a tocar por fase

| Fase | Archivos |
|---|---|
| 2 | `FolletoPage.astro`, `folletos.css`, `ofertasSeo.js`, `bajadas.js`, `supermercados.js`, syncs de Aldi y Lidl (fecha de inicio) |
| 3 | `src/pages/supermercados/folletos/`, `src/pages/ca/supermercats/fullets/`, `SiteNav.astro`, `supermercados/index.astro` |
| 4 | `folletos.js` (un lector por cadena), `folleto.js` (unificar con Bonpreu), `folletos.test.mjs` |
| 5–6 | Nuevas rutas por zona y por fecha, tabla `flyers`, `astro.config.mjs` (sitemap propio) |
| Todas | `check-seo.mjs` (comprobaciones nuevas), `public/llms.txt` |
