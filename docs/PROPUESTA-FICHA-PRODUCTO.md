# Propuesta: nueva ficha de producto

Fecha: 01-12-2026. Rediseño de `/supermercados/<cadena>/p/<slug>/` con el lenguaje de
`DESIGN.md` y pensado para ganar a RadarSuper (análisis en `COMPETENCIA-RADARSUPER.md` y en
la sesión del 01-12-2026).

**Idea central:** RadarSuper es una ficha de *un* súper con mucho texto de IA. La nuestra
responde lo que ellos no pueden: **¿dónde está más barato este producto?**, con datos
verificables, una página ligera y sin texto de relleno.

---

## 1. Esqueleto (de arriba abajo)

> Las cifras de Lidl, Carrefour y las fechas de cambio de precio de este documento son
> **ilustrativas**; solo el precio de Mercadona (5,10 €) es real.

```
┌──────────────────────────────────────────────────────────────────────┐
│ INICIO › SUPERMERCADOS › MERCADONA › ACEITE, VINAGRE Y SAL › …       │  4.1 migas
├───────────────────────┬──────────────────────────────────────────────┤
│                       │ [logo] MERCADONA                             │
│   foto 1:1 sobre      │ Aceite de coco virgen Hacendado 450 ml       │  H1
│   beige, cuadrado     │ HACENDADO · 450 ML · ACEITE, VINAGRE Y SAL   │  metadatos
│   blanco con sombra   │                                              │
│                       │ 5,10 €   11,33 €/L                           │  precio
│  [OFERTA] (pastilla)  │ Precio en Mercadona el 1-12-2026 · Madrid ✎  │  fecha + zona
│                       │ ┌──────────────────────────────────────────┐ │
│                       │ │ ↘ En Lidl, 1,20 €/L más barato  →        │ │  veredicto (azul)
│                       │ └──────────────────────────────────────────┘ │
│                       │ [Nutri-Score E] [Sin gluten]                 │
│                       │ (AÑADIR A LA LISTA)  (VER EN MERCADONA ↗)    │  4.7
├───────────────────────┴──────────────────────────────────────────────┤
│ Respuesta directa (2–3 frases con datos, sin IA)                     │  §2
├──────────────┬──────────────┬──────────────┬─────────────────────────┤
│ COMPARAR ↗   │ PRECIO ↗     │ NUTRICIÓN ↗  │ PREGUNTAS ↗             │  4.3 bloques (anclas)
├──────────────┴──────────────┴──────────────┴─────────────────────────┤
│ COMPARAR · ¿DÓNDE ESTÁ MÁS BARATO?                                   │  §3 tabla
│ 1 [Lidl]      Aceite de coco Vitasia 400 ml   ALTERNATIVA  10,13 €/L │
│ 2 [Mercadona] Este producto                                11,33 €/L │
│ 3 [Carrefour] Aceite de coco Carrefour Bio…   ALTERNATIVA  13,90 €/L │
├──────────────────────────────────────────────────────────────────────┤
│ PRECIO · EVOLUCIÓN                                                   │  §4
├──────────────────────────────────────────────────────────────────────┤
│ NUTRICIÓN E INGREDIENTES   tabla │ ingredientes, alérgenos           │  §5
├──────────────────────────────────────────────────────────────────────┤
│ FICHA DEL PRODUCTO (marca, formato, denominación, EAN, fabricante…)  │  §6
├──────────────────────────────────────────────────────────────────────┤
│ PREGUNTAS FRECUENTES                                                 │  4.9
├──────────────────────────────────────────────────────────────────────┤
│ MÁS EN «ACEITE, VINAGRE Y SAL» DE MERCADONA   tarjetas 4.6 ×6        │  §8
├──────────────────────────────────────────────────────────────────────┤
│ CTA final en tinta (app)                                             │  4.10
└──────────────────────────────────────────────────────────────────────┘
```

Móvil (≤600 px): foto más pequeña a la izquierda del precio, el veredicto justo debajo y la
tabla de comparación es lo primero tras el resumen. Los bloques-ancla pasan a fila deslizable.

---

## 2. Secciones

### 2.1 Cabecera de producto
- Sin cabecera azul a todo el ancho: el protagonista es el producto. Dos columnas: foto (1:1,
  beige, cuadrado blanco con sombra, como el logo de §4.6) y resumen.
- **H1 = nombre normalizado + marca + formato** («Aceite de coco virgen Hacendado 450 ml»).
  Se corrige la capitalización de la cadena («70% Alcohol de Limpieza…» → «Alcohol de
  limpieza 70 % perfumado Bosque Verde 1 l»). Peso 900, en caja normal (no mayúsculas): un
  nombre de producto ocupa 2 líneas y en mayúsculas desborda. Excepción a §3 de `DESIGN.md`.
- Precio grande (900), €/kg·l·ud al lado, precio anterior tachado si hay oferta.
- **Fecha del precio visible** («Precio en Mercadona el 1-12-2026») y zona con el chip de CP.
- **Veredicto** en una pastilla azul que baja a la tabla: «En Lidl, 1,20 €/L más barato» o
  «Es el más barato de 7 cadenas». Es el gancho que RadarSuper no tiene.
- Etiquetas: Nutri-Score, Sin gluten, Oferta. Botones: «Añadir a la lista» (abre la app o lleva a
  descargarla) y «Ver en Mercadona ↗» (`nofollow`).

### 2.2 Respuesta directa (para Google y los asistentes)
Párrafo de 40–60 palabras **generado con datos**, no con IA:
> El aceite de coco virgen Hacendado (450 ml) cuesta 5,10 € en Mercadona (11,33 €/L) a 1 de
> diciembre de 2026. Entre 6 cadenas, la alternativa más barata por litro es Vitasia en Lidl
> (10,13 €/L). El último cambio de precio fue el 3-11-2026: bajó de 5,45 € a 5,10 €.

Es lo que buscan los fragmentos destacados y AEO. Cumple la regla AEO: solo afirma datos reales.

### 2.3 Bloques-ancla (§4.3)
Cuatro bloques (Comparar · Precio · Nutrición · Preguntas) que **bajan a su sección**: no
ocultan nada. El activo se marca en azul al hacer scroll. Solo aparecen los que tienen datos.

### 2.4 ¿Dónde está más barato? (la sección clave)
- Tabla ordenada por €/unidad con la fila de este producto incluida: logo, nombre en esa
  cadena (enlace a su ficha), formato, precio, €/unidad y diferencia («+1,20 €/L»).
- Etiqueta por fila: **MISMO PRODUCTO** (mismo EAN, tinta) o **ALTERNATIVA** (beige). La más
  barata lleva la raya azul de 4 px.
- Precios de referencia en el HTML (Google los lee) y recálculo por CP en el navegador.
- Nota corta: «Alternativas por tipo de producto: revisa el formato».

### 2.5 Evolución del precio
- **Ya posible:** último cambio (`prev_unit_price`, `price_changed_at`, `price_delta_pct`,
  los mismos datos que `/bajadas/`): «Bajó un 6 % el 3-11-2026». Si no hay ninguno: «Sin
  cambios de precio desde …». Y un enlace a las ofertas o al folleto de la cadena si aparece en ellos.
- **Con histórico (fase 2):** mínimo, máximo, número de cambios y un gráfico SVG estático
  (sin librerías) a partir de una tabla `price_history` que hay que **empezar a llenar ya**:
  el histórico no se puede recuperar hacia atrás, y es la mayor ventaja de RadarSuper.
- Honestidad: nuestros syncs son semanales; no decimos «a diario».

### 2.6 Nutrición e ingredientes
Dos columnas: tabla nutricional con la unidad correcta (100 g o 100 ml, sin mezclarlas como
RadarSuper), Nutri-Score e índice alimentario | ingredientes, con los alérgenos en negrita,
y pastillas de alérgenos y «sin gluten». Fuente debajo. **Si no hay datos, la sección
no se pinta** (nada de «Todavía no tenemos…»).

### 2.7 Ficha del producto
Rejilla al estilo §4.8 (raya de 2 px, sin numeración): marca, formato, denominación legal,
categoría (enlazada), EAN, fabricante u operador, origen, conservación y preparación.

### 2.8 Preguntas frecuentes (§4.9 + `FAQPage`)
De 4 a 8 preguntas **generadas solo si tenemos la respuesta**:
- ¿Cuánto cuesta {producto} en {cadena}?
- ¿Dónde está más barato {producto}?
- ¿Cuál es su precio por {kilo/litro}?
- ¿Ha bajado de precio? (último cambio)
- ¿Qué ingredientes lleva? ¿Tiene alérgenos o gluten?
- ¿Cuántas calorías tiene? (por 100 g o por 100 ml, según la tabla)
- ¿Quién lo fabrica?

Google ya casi no muestra el resultado enriquecido de FAQ, pero ayuda a los asistentes de IA
y alarga la página con contenido útil.

### 2.9 Más de la misma categoría
Seis tarjetas §4.6 **de la misma categoría y cadena** (no «Otros productos comparados» al
azar como ahora, ni aceite de oliva para un aceite de coco como RadarSuper), más enlaces a
«Ver todo {categoría} en {cadena} →», `/ofertas/` y `/bajadas/` de la cadena.

### 2.10 CTA final y fuente
CTA §4.10 de la app. Debajo, la fuente y el método: «Precios de la web de cada cadena,
actualizados el {fecha}. Cómo comparamos →» (página de metodología: §3.4).

---

## 3. SEO técnico

### 3.1 Title y description
- Title: `{Producto} {marca} {formato}: precio en {Cadena} y {N} súper más | QuéFalta`
  (≤ 65 caracteres; si no cabe, se quita primero el formato y después el «y N súper»).
- Description: precio, €/unidad y veredicto («más barato en Lidl: 10,13 €/L») y la fecha.

### 3.2 Schema
- `ItemPage` (`mainEntity` → Product, `dateModified` = fecha del precio, `publisher`).
- `Product`: `gtin`, `brand`, `category`, `image`, `description` **propia del producto**
  (hoy repite la meta description), `nutrition` cuando la haya.
- `Offer` con `priceValidUntil` (siguiente sync + 7 días), `availability`, y
  `priceSpecification` → `UnitPriceSpecification` (precio por kg o por l).
- `AggregateOffer` solo con el mismo EAN (como hoy).
- `FAQPage` y `BreadcrumbList`.
- `og:type=product`, `product:price:amount` y `product:price:currency`.

### 3.3 Rendimiento (nuestra ventaja: hoy son 52 KB frente a 620 KB)
- La ficha pasa a componentes **Astro sin JavaScript**. Hoy es entera una isla React con
  `client:load`. Quedan como islas pequeñas: el chip de CP (recalcula la tabla) y «Añadir a la lista».
- Presupuesto: HTML < 100 KB, ≤ 80 enlaces, LCP = foto con `fetchpriority=high`.
- Anuncios: como hoy (diferidos, nunca en contenedores sticky ni con scroll).

### 3.4 Autoría (E-E-A-T)
Una página «Cómo comparamos los precios» (fuentes, frecuencia, cómo se emparejan las
alternativas, qué no hacemos) enlazada desde cada ficha y declarada en `publishingPrinciples`.
Si se quiere un responsable con nombre, va en esa página (decisión del dueño).

### 3.5 Cobertura (lo que más posiciones da)
Hoy se indexan ~21.400 fichas, de Mercadona solo 1.636: el aceite de coco no existe para
Google. Nuevo criterio para indexar una ficha (cualquiera de estos):
1. Mismo EAN en ≥ 2 cadenas (como hoy).
2. Marca propia con ≥ 2 alternativas.
3. Ingredientes **y** nutrición completos.
Objetivo: todo Mercadona (~4.500) y Lidl primero, y vigilar el tiempo de compilación.

---

## 4. Fases

| Fase | Qué | Necesita |
|---|---|---|
| **F1** | Nueva plantilla Astro (§2.1–2.4, 2.6–2.10), title/H1/schema nuevos, último cambio de precio | Solo código |
| **F2** | Tabla `price_history` (trigger al cambiar `unit_price`) + sección de evolución con mínimo/máximo/gráfico | SQL a ejecutar por ti; datos útiles en ~2 meses |
| **F3** | Más cobertura (Mercadona entero, Lidl) + página de metodología | Medir el tiempo de build |
| **F4** | Imagen OG 1200×630 por ficha y versión catalana con el mismo diseño | — |

Pruebas en cada fase: 1440 y 375 px, claro y oscuro, `scrollWidth` = ancho de la ventana,
anuncios cargando y `check-seo` en verde.

## 5. Decisiones abiertas
1. H1 en caja normal (propuesta) o en MAYÚSCULAS como el resto de títulos.
2. Empezar ya la tabla `price_history` (recomendado: cada semana que pasa es histórico perdido).
3. Nombre del responsable en la página de metodología, o firmar solo como QuéFalta.
