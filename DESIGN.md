# Diseño de quefalta.es

Guía para llevar el nuevo lenguaje visual al resto de la web. Nace del rediseño de
`/supermercados/` (27-11-2026), que adapta el estilo de vraivelo.com (catálogo `/shop/`)
a QuéFalta con el azul de la marca.

**Implementación de referencia:** `src/pages/supermercados/index.astro` (clases `sx-*`).
Ante cualquier duda, manda lo que hay en ese archivo.

---

## 1. Principios

1. **Contundente, no vacío.** Títulos muy pesados en mayúsculas, bloques con fondo y bordes
   claros. Nada de tarjetas blancas flotando en mucho espacio en blanco.
2. **Azul + beige + tinta.** Azul de la web para la cabecera, lo seleccionado y el acento (único
   color de acento); beige para superficies secundarias; casi negro para texto y CTA final.
3. **Esquinas rectas.** Bloques, tarjetas, lateral y cabecera sin redondeo. Solo son
   redondos las pastillas (botones, etiquetas) y los círculos de flecha.
4. **Lo justo en cada bloque.** Sin datos de relleno: ni cifras decorativas, ni numeración,
   ni logos repetidos si ya están en otro sitio de la página.
5. **El hover cuenta algo.** Todo lo que se pulsa reacciona: sube, marca el borde, gira la
   flecha o subraya. Nada que no sea pulsable se mueve.

---

## 2. Tokens

Se declaran en el contenedor de la página (hoy `.sx`). Al extenderlo a más páginas, moverlos
a una hoja común (propuesta: `src/styles/qf-design.css`, prefijo `--qf-`).

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--sx-ink` | `#0b0d10` | `#0b0d10` | CTA final, barra «Ver…», botón principal |
| `--sx-fg` | `var(--ink)` | `var(--ink)` | Texto principal, bordes de hover, rayas gruesas |
| `--sx-beige` | `#f4f2ee` | `#1b1b23` | Lateral, bloques inactivos, fondo del logo en tarjetas |
| `--sx-beige-2` | `#ece9e3` | `#23232c` | Hover sobre beige |
| `--sx-muted` | `#5b606a` | `#a3a3ad` | Entradillas, descripciones, metadatos |
| `--sx-hi` | `var(--accent)` | `var(--accent)` | Acento: subrayados, flechas activas, etiquetas, rayas |
| `--sx-hi-text` | `var(--accent)` | `var(--accent)` | Texto en azul (antetítulos, metadatos destacados) |
| `--sx-line` | `rgba(11,13,16,.12)` | `rgba(255,255,255,.14)` | Bordes finos y separadores |
| `--sx-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | — | Todas las transiciones |
| `--sx-font` | `'Outfit', var(--geo)` | — | Tipografía de la página |
| `--sx-pad` | `clamp(16px, 3.5vw, 48px)` | — | Margen lateral de la página |

- **El acento es siempre el azul de la web (`--accent`, `#2f6cb5`).** El ámbar de Vraivelo
  se descartó (decisión del usuario).
- Sobre azul o tinta, el texto va **en blanco**.
- Sobre fondo tinta, el azul pierde contraste: para texto pequeño en azul sobre negro usar
  `#8fb6e6` (antetítulo del CTA, flecha de la barra «Ver catálogo»).
- La cabecera y el bloque activo usan el azul base de la web, no tinta.

---

## 3. Tipografía

**Outfit** (Google Fonts, pesos 500–900). Hoy se carga solo en `/supermercados/` con
`<link slot="head" …>`. Al extenderla, pasarla al `<link>` de fuentes de `Layout.astro` y
quitar las familias que dejen de usarse.

| Elemento | Tamaño | Peso | Estilo |
|---|---|---|---|
| Título de cabecera (h1) | `clamp(17px, 2.18vw, 32px)`, 1 línea en ≥1024 px (`nowrap`) | 900 | MAYÚSCULAS, `letter-spacing: -0.035em`, `line-height: 1` |
| Título de sección grande (h2 del texto SEO) | `clamp(27px, 3.68vw, 58px)` (FAQ: `clamp(26px, 2.56vw, 38px)`; CTA: `clamp(22px, 2.88vw, 42px)`) | 900 | MAYÚSCULAS, `-0.045em`, `line-height: .92` |
| Título de panel (h2) | `clamp(21px, 2.08vw, 30px)` | 900 | MAYÚSCULAS, `-0.035em` |
| Nombre de bloque/pestaña | `clamp(14px, 1.41vw, 19px)` (13 px en móvil) | 900 | MAYÚSCULAS, `-0.03em` |
| Título de tarjeta | `clamp(20px, 1.6vw, 24px)` | 900 | Normal, `-0.025em` |
| Título de lateral | 21 px | 900 | MAYÚSCULAS |
| Apartado (h3 del texto) | 22 px | 800 | Normal |
| Pregunta de FAQ | 18 px | 800 | Normal |
| Antetítulo / kicker | 12 px | 700–800 | MAYÚSCULAS, `letter-spacing: .2–.24em`, en azul |
| Metadatos de tarjeta | 11 px | 700 | MAYÚSCULAS, `.14em`; el primero en azul |
| Botones y CTA de tarjeta | 12–14 px | 800 | MAYÚSCULAS, `.08–.1em` |
| Texto corrido | 14.5–17 px | 400–500 | `line-height: 1.55–1.7`, color `--sx-muted` |

Reglas:
- Títulos con `text-wrap: balance`.
- Mayúsculas solo en títulos, etiquetas y botones; nunca en párrafos ni en preguntas.
- Nada de cursivas ni de la serif (Newsreader) en las páginas nuevas.

---

## 4. Componentes

### 4.1 Migas
Fila en mayúsculas (12 px, 700, `.14em`), el último elemento en `--sx-muted`. Enlaces en
`--sx-fg`; al pasar el ratón, subrayado azul de 2 px.

### 4.2 Cabecera azul (`.sx-hero`)
- Fondo azul liso de la web (`--accent`), sin degradados. Esquinas rectas, ancho completo.
- Contiene **solo** el h1 y una entradilla (13 px, máx. 576 px, blanco).
- **No** lleva antetítulo, cifras ni tiras de logos.
- Padding `clamp(17px, 2.05vw, 28px) clamp(14px, 2.56vw, 36px)`; en móvil `14px 12px`.

### 4.3 Bloques de navegación (`.sx-tab`)
Las vistas principales de una página (p. ej. Catálogo, Ofertas, Folletos, Tiendas).
- Rejilla de columnas **iguales** a todo el ancho, separadas por **8 px**
  (`repeat(n, minmax(0, 1fr))`); 2 columnas por debajo de 1100 px.
- Bloques compactos: alto mínimo 66 px, padding 13 px, descripción 11 px, círculo de 26 px.
- Cada bloque: fondo beige, nombre en grande, una línea de descripción y un círculo con
  flecha ↗ a la derecha. **Sin numeración ni contadores.**
- Activo: fondo azul (`--accent`), texto blanco, raya blanca de 4 px abajo y círculo blanco con
  la flecha azul girada 45°. Igual en claro y oscuro.
- Hover (solo con ratón, `@media (hover: hover)`): sube 4 px, borde 1.5 px en `--sx-fg`,
  sombra `0 24px 48px -28px rgba(11,13,16,.55)`, la raya azul crece de 0 a 100 % y la flecha
  se vuelve azul y gira 45°.
- Accesibilidad: `role="tablist"/"tab"/"tabpanel"`, flechas ←/→ entre bloques, el hash
  (`#ofertas`) abre su vista. Todas las vistas van en el HTML (para Google); el script solo
  muestra u oculta.

### 4.4 Lateral (`.sx-side`)
- Ancho 17rem, fondo beige, esquinas rectas, `position: sticky` (top 76 px) y alto máximo de
  la ventana (`calc(100vh - 92px)`).
- Cabecera: título en MAYÚSCULAS 900 + recuento en azul, con raya de 2 px en `--sx-fg` debajo.
- Enlaces con logo de 22 px sobre fondo blanco; hover: fondo blanco y subrayado azul que crece.
- Su borde superior se alinea con el título del panel de al lado (no con la cabecera).
- En ≤900 px pasa a una fila deslizable de pastillas redondas.

### 4.5 Cabecera de panel
Kicker en azul (12 px, MAYÚSCULAS) + h2 en MAYÚSCULAS 900 + entradilla opcional en
`--sx-muted`, cerrados por una línea fina (`--sx-line`).

### 4.6 Tarjeta (`.sx-card`)
- Fondo `--surface`, borde 1 px `--sx-line`, **esquinas rectas**.
- Zona superior 16:9 en beige con el logo (64 px) sobre un cuadrado blanco con sombra suave.
- Etiqueta opcional arriba a la izquierda (pastilla azul con texto blanco, o tinta).
- Cuerpo: metadatos en mayúsculas (el primero en azul) → título 900 → descripción → pie.
- Pie con línea superior y, según el caso:
  - **Tarjeta-enlace:** texto en mayúsculas + círculo con flecha. El enlace del título se
    estira a toda la tarjeta (`::after { inset: 0 }`).
  - **Tarjeta con acciones:** pastillas de botón (§4.7). No se estira ningún enlace.
- Hover: sube 6 px, borde en `--sx-fg`, sombra grande, el logo crece a 1.1, sube la barra
  tinta «VER … →», el título se subraya en azul (3 px) y la flecha se vuelve azul y gira 45°.
- Estado «no disponible» (`.is-off`): fondo transparente y logo en gris al 55 %.
- Rejilla: `repeat(auto-fill, minmax(min(100%, 15.5rem), 1fr))`, separación 14 px.

### 4.7 Botones
- **Pastilla secundaria:** borde 1.5 px `--sx-line`, texto en mayúsculas 800 12 px; hover:
  borde `--sx-fg`.
- **Pastilla principal:** fondo tinta, texto blanco; hover: fondo azul.
- **Botón de CTA:** 50 px de alto, fondo azul, texto blanco en mayúsculas, con ↗; variante
  fantasma con borde blanco al 40 % (hover: fondo blanco, texto tinta).

### 4.8 Lista de apartados (texto SEO)
Cabecera a dos columnas en ≥1024 px: antetítulo + h2 enorme a la izquierda, entradilla a la
derecha. Debajo, rejilla de 3 columnas (2 en ≤1100 px, 1 en ≤600 px). Cada apartado lleva
una raya superior de 2 px en `--sx-fg`, un número en azul (01, 02…), h3 y párrafo. Los enlaces
del texto van en `--sx-fg` con subrayado azul de 2 px.

> La numeración se permite **aquí** porque ordena un texto largo; no en bloques de navegación.

### 4.9 Preguntas frecuentes
Dos columnas en ≥1024 px (título a la izquierda, 22rem; preguntas a la derecha). Lista con raya
superior de 2 px y separadores finos. Cada pregunta: texto 800 18 px y círculo beige con «+»;
abierta, el círculo se vuelve azul, el «+» blanco y gira 45°. Las mismas preguntas alimentan
el schema `FAQPage`.

### 4.10 CTA final
Bloque tinta a todo el ancho, esquinas rectas: antetítulo en azul claro (`#8fb6e6`) + título
900 en MAYÚSCULAS (máx. 16ch) a la izquierda; botones de App Store y Google Play a la derecha.

---

## 5. Movimiento

- Curva única: `--sx-ease` = `cubic-bezier(0.22, 1, 0.36, 1)`.
- Duraciones: 0.3 s para color y borde, 0.45–0.5 s para desplazamientos y sombras, 0.7 s para
  el zoom del logo.
- Los efectos de hover solo dentro de `@media (hover: hover)` (en móvil se quedan «pegados»).
- Con `prefers-reduced-motion: reduce` se quitan las transiciones de bloques, tarjetas, logos,
  barra «Ver…», flechas y FAQ.

---

## 6. Responsive

| Ancho | Cambios |
|---|---|
| ≥1024 px | h1 en una línea; texto SEO y FAQ a dos columnas |
| ≤1100 px | Bloques de navegación y apartados a 2 columnas |
| ≤900 px | Desaparece la columna lateral: el lateral pasa a fila deslizable encima del contenido |
| ≤600 px | Cabecera más compacta, h1 `clamp(15px, 4.64vw, 22px)`, bloques sin flecha, apartados en 1 columna |

- Entre 1440 y 1919 px el `<main>` lleva 200 px de margen por lado (Layout.astro) para los
  anuncios laterales automáticos; la cabecera, el pie y el fondo de la portada (`.cmp-hero`)
  siguen a todo el ancho. Un fondo nuevo que deba llegar al borde necesita el mismo truco
  (`margin-inline: -200px` + relleno) dentro de esa media query.
- Comprobar siempre que `document.documentElement.scrollWidth` = ancho de la ventana en
  375 px: los títulos en MAYÚSCULAS 900 desbordan con facilidad. Los hijos de rejilla con
  títulos largos llevan `min-width: 0`.

---

## 7. Modo oscuro

Se apoya en `[data-theme="dark"]`. Cambian beige, beige-2, gris de texto y líneas (tabla §2).
La cabecera y el bloque activo siguen en azul y el CTA en tinta. La pastilla principal se
invierte a fondo blanco con texto tinta. Los logos van siempre sobre blanco.

---

## 8. Qué no hacer

- Usar ámbar, naranja u otro acento distinto del azul de la web.
- Esquinas redondeadas en bloques, tarjetas, lateral o cabeceras.
- Antetítulos encima del h1 de la cabecera, cifras decorativas o tiras de logos repetidas.
- Números o contadores en los bloques de navegación.
- Títulos de cabecera que ocupen varias líneas en escritorio.
- Hover en elementos no pulsables, o hover sin `@media (hover: hover)`.
- Anidar `<main>` (ya lo pone `Layout.astro`).
- Meter anuncios dentro del lateral o de contenedores con scroll propio (regla de AdSense).

---

## 9. Plan para extenderlo

1. Sacar los tokens y componentes de `index.astro` a `src/styles/qf-design.css` (prefijo
   `--qf-`/`.qf-`) y cargar Outfit desde `Layout.astro`.
2. `/ca/supermercats/` (índice): misma plantilla en catalán.
3. Páginas de cadena `/supermercados/<cadena>/` y sus `ofertas/` y `bajadas/`: cabecera en
   tinta, lateral de categorías con el estilo §4.4 y tarjetas de producto con §4.6.
4. `/precios/`, `/productos/` y fichas de producto.
5. Portada (comparador) y menú, al final y con cuidado: es la página con más tráfico.

En cada paso: probar a 1440 px y 375 px, en claro y oscuro, y revisar que los anuncios siguen
cargando igual.
