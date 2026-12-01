# Estructura de quefalta.es: diagnóstico y propuesta

> **Plan de trabajo y estado por fases: [PLAN-ESTRUCTURA-WEB.md](PLAN-ESTRUCTURA-WEB.md).**
> Actualización 27-11: el bloqueo de `?p=` en robots.txt ya está retirado (ce93fda). Lo que aquí se dice de «bloqueada» describe el estado del día del diagnóstico.

*27 de noviembre de 2026. Basado en el código (`src/pages`, `src/lib/productoApi.js`, `rutas.js`) y en el HTML servido en producción, que es lo que ve Google. Es el paso previo a [COMPETENCIA-RADARSUPER.md](COMPETENCIA-RADARSUPER.md): antes de añadir miles de páginas de tiendas y festivos, la estructura actual tiene que funcionar.*

---

## 1. Resumen

Tienes razón en que la web está mal estructurada, aunque el problema de fondo no es la URL. Es que **casi todo el enlazado interno apunta a direcciones que Google tiene prohibido rastrear**.

- Hoy hay unas 22.300 fichas indexables (`/producto/<cadena>/<id>/`). Pero los enlaces que llevan a ellas desde el catálogo, las ofertas, las bajadas, el comparador y la propia ficha («parecidos») van a `/producto/?p=<cadena>/<id>`. Esa dirección está bloqueada en `robots.txt` desde el 26-11.
- El salto a la dirección limpia lo hace JavaScript: un `fetch HEAD` y después `location.replace`. Google no lo sigue como un enlace.
- Resultado: **las fichas se descubren casi solo por el sitemap**. No reciben autoridad desde las páginas fuertes, que son las de cadena, ofertas y comparador.

La URL que no cuelga de `/supermercados/` es el síntoma visible. Lo que más rendimiento da arreglar es el enlazado, las categorías y las migas de pan. Cambiar la URL es la parte de más riesgo y menos beneficio, así que va después y en un solo movimiento (§5).

---

## 2. Mapa actual

```
/                                   comparador (home)
/buscar/?q=                         resultados (noindex)
/supermercados/                     hub de 21 cadenas
/supermercados/<slug>/              catálogo (isla React; ?cat=… y ?ofertas=1 solo en el navegador)
/supermercados/<slug>/ofertas/      16 cadenas
/supermercados/<slug>/bajadas/      19 cadenas
/supermercados/<slug>/marca-blanca/ 18 cadenas
/producto/<store>/<id>/             22.360 fichas generadas al compilar (sin carpeta de cadena)
/producto/?p=<store>/<id>           el resto (~210.000), pintado en el navegador, noindex + bloqueado en robots
/productos/ y /productos/<letra>/   índice alfabético (27 páginas)
/precios/ y /precios/<básico>/      32 básicos
/cocina/                            «Productos para el hogar» (Amazon)
/novedades/                         historial de versiones de la app
/blog/…                             borrador, noindex
/como-funciona/, /preguntas/, /apoyar/, legales
/ca/…                               comparador, supermercats (+ofertes, baixades), preguntes, cuina
```

El sitemap (`sitemap-0.xml`, un único fichero) tiene 22.566 URLs, **sin `lastmod`**. Por tipo:
- 22.360 fichas: Carrefour 6.206, Alcampo 2.023, BM 1.858, Mercadona 1.636, Consum 1.622, Eroski 1.571, Caprabo 1.319, Esclat 1.091, Lidl 938…
- 112 páginas de cadena (ofertas, bajadas y marca blanca)
- 33 de precios
- 27 de productos
- 57 en catalán

---

## 3. Problemas, ordenados por impacto

### 3.1 🔴 El enlazado interno va a URLs bloqueadas

`productLink()` (`src/lib/productoApi.js:65`) genera `/producto/?p=…`. La usan:
- `ui.jsx:77`: cada tarjeta del catálogo, de las ofertas y de las bajadas.
- `CompareAside.jsx:126`: el ranking del comparador.
- `ProductPage.jsx:94` y `:141`: los «parecidos» y los «mismo producto» dentro de la ficha.

Medido en el HTML de producción:

| Página | Enlaces a `?p=` (bloqueados) | Enlaces a fichas limpias |
|---|---|---|
| `/supermercados/carrefour/ofertas/` (3.656 ofertas) | todos los de las tarjetas | 0 |
| `/supermercados/bonpreu/ofertas/` (3.952 ofertas) | todos | 0 |
| `/producto/mercadona/4241/` (ficha) | 8 | 9 |
| `/supermercados/mercadona/` (catálogo) | 0, porque la rejilla no está en el HTML (§3.2) | 36 (24 comparados + 12 de marca blanca) |
| `/ca/supermercats/mercadona/` | 0 | **0** |
| `/precios/leche-entera/` | 0 | **0**: enlaza a `/buscar/?q=` |

Muchas de esas tarjetas sí tienen ficha generada. Por ejemplo, las 6.206 de Carrefour salen en las ofertas de Carrefour, pero se enlazan por la vía bloqueada.

### 3.2 🔴 El catálogo no existe para Google

`/supermercados/<slug>/` monta `StoreCatalog` con `client:load`, y los productos se piden a Supabase **en el navegador**. El HTML (58 KB) solo lleva textos y 36 fichas de ejemplo. Las categorías (`?cat=…`) se cambian con `history.pushState`: **no hay ninguna página de categoría** que Google pueda ver.

Efecto:
- Búsquedas como «yogures mercadona», «cervezas lidl» o «congelados bonpreu» no tienen página de destino. RadarSuper tiene 195 páginas de categoría (`/mercadona/c/…`).
- De los ~6.000 productos de Mercadona, Google solo llega desde el catálogo a 36.

### 3.3 🟠 Jerarquía y migas de pan incoherentes

Hay dos raíces distintas según la plantilla:
- Ofertas: `Inicio › Supermercados › Carrefour › Ofertas`.
- Ficha, marca blanca y productos: `Comparador › Mercadona › …`.

En la ficha, además, **lo visible y el JSON-LD no coinciden**:
- Visible: `Comparador › Mercadona › Aceite, vinagre y sal`, con la categoría sin enlace porque no tiene página.
- JSON-LD: `Comparador › Mercadona › Marca blanca › Aceite de oliva 0,4º Hacendado`.

Google pide que el `BreadcrumbList` refleje la ruta visible.

### 3.4 🟠 La URL de la ficha sale de la cadena

`/supermercados/mercadona/` → `/producto/mercadona/4241/`. Lo que dices:
- La ficha no está en la «carpeta» de su cadena.
- La URL es solo un ID, sin palabras («aceite-oliva-hacendado»).
- El slug de la cadena cambia según la sección: `/supermercados/bonpreu/` frente a `/producto/esclat/…`.

Esto tiene **menos peso SEO** del que parece, porque Google se guía más por los enlaces y las migas que por la carpeta. Pero sí importa para:
- La coherencia con lo que viene: `/supermercados/mercadona/tiendas/…`.
- Poder medir en Search Console por cadena con un filtro de URL (`/supermercados/mercadona/`).
- Lo que ve el usuario en la barra y en el resultado de Google.

### 3.5 🟠 El catalán está a medias

- No hay fichas en catalán: `/ca/producte/<store>/<id>/` devuelve 302 → 404. Solo existe la base `?p=`, que está bloqueada.
- Tampoco hay versión `/ca/` de `/precios/`, `/productos/` ni `marca-blanca`.
- Las fichas no llevan `hreflang`.
- El catálogo en catalán no enlaza a **ningún** producto.

Para Bonpreu, bonÀrea, Condis o Ametller, que es nuestro terreno sin competencia, la búsqueda en catalán no tiene a dónde llegar.

### 3.6 🟡 Nombres de sección mal elegidos
- `/novedades/` es el historial de versiones de la app. Ocupa el nombre que necesitamos para «novedades de Mercadona» (productos nuevos), como `/mercadona/novedades` de RadarSuper. La app ya tiene esa pantalla, con `catalog_first_seen`.
- `/cocina/` se titula «Productos para el hogar» (Amazon): la URL no corresponde al contenido.
- `/productos/<letra>/` es un índice alfabético: ni el usuario ni Google buscan «productos que empiezan por L». Las categorías lo sustituyen con ventaja.
- El menú principal tiene Comparador, Cómo funciona, Supermercados, Preguntas, Novedades y Apoyar. **No aparecen Precios ni Ofertas**, que son las secciones con más intención de búsqueda.

### 3.7 🟡 Sitemap poco útil para diagnosticar
- Es un solo fichero y no lleva `lastmod`.
- Search Console no puede dar la cobertura por tipo («de las fichas de Lidl, ¿cuántas están indexadas?»).
- Google tampoco sabe qué páginas cambiaron con el sync de esta semana.

### 3.8 🟡 Las páginas que no existen dan 302 → `/404.html`
Pasa con `/producto/lidl/123/`, `/supermercados/mercadona/ofertas/` y cualquier URL inexistente. Ya se decidió no tocarlo. Aun así, con un directorio de tiendas, donde las tiendas cierran y las fichas de producto desaparecen, un 404 o 410 real pesa más, así que conviene revisarlo cuando llegue ese momento.

---

## 4. Estructura objetivo

Hay una regla que vale para todo: **cada cosa cuelga de su cadena**, y todo lo transversal (comparar entre cadenas) va en su propia sección.

```
/                                              comparador
/supermercados/                                las 21 cadenas
/supermercados/mercadona/                      catálogo: categorías + destacados EN EL HTML
/supermercados/mercadona/<categoria>/          NUEVO: categoría indexable, con paginación
/supermercados/mercadona/p/<id>/               ficha (antes /producto/mercadona/<id>/)
/supermercados/mercadona/ofertas/
/supermercados/mercadona/bajadas/
/supermercados/mercadona/novedades/            NUEVO: productos nuevos (catalog_first_seen)
/supermercados/mercadona/marca-blanca/
/supermercados/mercadona/tiendas/…             FUTURO: provincia › municipio › tienda
/precios/  /precios/<basico>/                  comparativas entre cadenas
/supermercados-abiertos/<festivo>/             FUTURO: festivos (transversal)
/supermercado-mas-barato/<ciudad>/             FUTURO: rankings locales (transversal)
/blog/…
/app/  /app/novedades/                         todo lo de la app (antes /como-funciona/, /novedades/)
/ca/supermercats/mercadona/…                   espejo en catalán con la misma forma (/p/<id>/, /<categoria>/…)
```

Migas de pan (visibles y en el JSON-LD, siempre iguales):
`Inicio › Supermercados › Mercadona › Aceite, especias y salsas › Aceite de oliva 0,4º Hacendado`

Detalles:
- **Slug de la cadena único** en toda la web: `bonpreu` también en las fichas, no `esclat`. Se traduce solo en la capa de datos (`catalogSlug`).
- **Ficha con ID y sin slug de nombre.** Así la redirección de las 22.360 URLs antiguas se resuelve con **una regla con comodines** en Amplify (`/producto/<store>/<id>/` → `/supermercados/<store>/p/<id>/`, más una regla aparte para `esclat` → `bonpreu`). Un slug con el nombre obligaría a mantener una lista de 22.000 redirecciones y aportaría poco. Si se quiere, se decide aparte (§6).
- **Categorías**: se usa la categoría de primer nivel de cada cadena, que ya está en `category_name`, con el nombre normalizado para el slug. Cada página lleva en el HTML el nombre, el precio, el precio por kilo o litro y el enlace de cada producto, más 24–48 productos por página con `?page=2` enlazado. Las de menos de N productos se marcan con `noindex`.
- `/productos/<letra>/` → redirección a `/supermercados/` o a categorías. `/cocina/` → `/hogar/` o `/productos-hogar/`.

---

## 5. Plan por fases

El orden pone primero lo que más rinde y menos riesgo tiene, y deja la migración de URLs para el final, en un solo movimiento.

### Fase 1: que los enlaces lleguen a las fichas (sin cambiar URLs)

Sin riesgo y con el mayor impacto. Pasos:
1. Que `productLink()` devuelva la **URL limpia** cuando la ficha está generada y `?p=` solo cuando no lo está.
   - Al compilar ya se sabe qué fichas se generan (`loadProductPages`, `loadOwnBrandPages`). Hay que publicar `/_data/fichas/<cadena>.json` con sus IDs (Carrefour, unos 6.200 IDs, pesa ~60 KB; Mercadona, ~15 KB). Las islas lo cargan una vez por cadena.
   - Con eso se quita el `fetch HEAD` + `location.replace` de `ProductPage.jsx:203`, que también provocaba un parpadeo.
2. Que las páginas de ofertas, bajadas y marca blanca **lleven los productos en el HTML** (al menos los de la primera pantalla), no solo pintados por la isla. Así sus miles de enlaces cuentan.
3. Que `/precios/<básico>/` enlace a las fichas de los productos que compara, en vez de a `/buscar/?q=`.
4. Unificar las migas: raíz «Inicio», la misma ruta visible y en el JSON-LD, y la categoría enlazada en cuanto exista (fase 2).
5. Dividir el sitemap por tipo (`sitemap-fichas-<cadena>.xml`, `sitemap-supermercados.xml`, `sitemap-precios.xml`…) con `lastmod` tomado del último sync de cada cadena.

Para comprobarlo: el mismo recuento de §3.1 sobre el HTML compilado (`check-seo.mjs` puede contar los enlaces `?p=` por página y fallar si los hay hacia fichas generadas). En Search Console, el informe de enlaces internos de las fichas y que suban las «descubiertas por rastreo» frente a las del sitemap.

### Fase 2: categorías y catálogo en el HTML
1. `/supermercados/<cadena>/<categoria>/` (+ `/ca/`) generadas al compilar, con lista de productos paginada.
2. El catálogo `/supermercados/<cadena>/` pasa a llevar en el HTML el árbol de categorías (enlaces reales, no `?cat=`) y destacados. La isla puede seguir encima para filtrar y buscar, pero el filtro de categoría **navega a la página de categoría** en vez de hacer `pushState` con `?cat=`.
3. `/supermercados/<cadena>/novedades/` con `catalog_first_seen`. `/novedades/` de la app → `/app/novedades/`.
4. Menú: Comparador · Supermercados · Precios · Ofertas · App.

### Fase 3: migración de URLs al silo, de una sola vez
1. Fichas `/producto/<store>/<id>/` → `/supermercados/<cadena>/p/<id>/`, en castellano y catalán. Redirección 301 con comodines en Amplify, **comprobada antes del despliegue** con una muestra de cada cadena, incluida `esclat` → `bonpreu` y los ids de bonÀrea con `~`.
2. Canónica, `og:url`, JSON-LD, el sitemap y `productPath()` apuntando a la nueva ruta en el mismo commit. `check-seo` que falle si queda algún `/producto/<store>/<id>/` en el HTML.
3. La página base de la app (`?p=`) pasa a `/supermercados/<cadena>/p/?id=…`, o se queda en `/producto/` como vista de la app. Sigue bloqueada en robots en cualquier caso.
4. Fichas en catalán `/ca/supermercats/<cadena>/p/<id>/` con `hreflang` es↔ca. Primero para las cadenas con nombre en catalán (Mercadona `lang=ca`, Bonpreu, bonÀrea) y después para el resto.
5. Avisar a Search Console: enviar el sitemap nuevo y mantener el viejo unas semanas para que Google vea las 301.

**Coste esperado**: una caída temporal de las fichas que ya posicionan (Mercadona desde el 23-11) durante 2–6 semanas mientras Google procesa las 301. Cuanto antes se haga, menos tráfico hay en juego: hoy son ~22.000 URLs, y con el directorio de tiendas y las categorías serán más del doble.

### Fase 4: lo nuevo, ya sobre la estructura limpia
Tiendas (`/supermercados/<cadena>/tiendas/…`), festivos y rankings por ciudad, según [COMPETENCIA-RADARSUPER.md](COMPETENCIA-RADARSUPER.md).

> **Excepción de calendario**: las páginas de festivos de diciembre (6-dic, 8-dic, Navidad, Sant Esteve) son transversales y no dependen de la migración. Si se quiere aprovechar la temporada, pueden salir ya con su URL definitiva (`/supermercados-abiertos/<festivo>/`) en paralelo a la fase 1.

---

## 6. Decisiones que necesito de ti

1. **¿Se migran las URLs de las fichas (fase 3)?** Te recomiendo que sí, pero después de las fases 1 y 2 y antes de crear las páginas de tiendas. Es lo que pedías, y cada mes que pasa hay más URLs que mover. La alternativa es no migrar y dejar `/producto/` para siempre: casi el mismo SEO, pero la incoherencia se queda.
2. **Forma de la ficha**: `/supermercados/mercadona/p/4241/` (recomendado: redirección con una sola regla) o `/supermercados/mercadona/aceite-oliva-hacendado-4241/` (más legible, pero 22.000 redirecciones explícitas; habría que confirmar si Amplify admite tantas).
3. **Categorías**: solo el primer nivel de cada cadena (recomendado para empezar, unas 20–30 por cadena) o también subcategorías.
4. **Productos sin ficha** (~210.000): seguir sin URL indexable (hoy) o generar fichas de un solo súper con «parecidos», que fue la opción que quedó abierta el 26-11. Esto choca con el techo del build estático (1,1 GB, 4–6 min) y probablemente obliga a SSR o a un build aparte. No hace falta decidirlo ahora.

---

## 7. Lo que no hace falta tocar
- `trailingSlash: 'always'` y el 301 de `/supermercados/mercadona` → `/supermercados/mercadona/` funcionan bien.
- Los `noindex` de `/buscar/` y de la página base `?p=`, y el bloqueo en robots, son correctos. Lo que falla es que los enlaces apunten ahí.
- `hreflang` es↔ca en las páginas de cadena: está bien hecho y hay que replicarlo en el resto.
