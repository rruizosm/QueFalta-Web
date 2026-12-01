# QuéFalta frente a RadarSuper: análisis competitivo y plan

*27 de noviembre de 2026. Datos leídos en directo de radarsuper.com (robots, sitemaps y páginas) y de quefalta.es. No hay datos de tráfico ni de volumen de búsqueda de ninguno de los dos: Ahrefs y Similarweb están instalados pero sin autorizar (`/mcp`). Los volúmenes que se citan son estimaciones cualitativas.*

---

## 1. Resumen

RadarSuper no nos gana por tener mejores datos de precios. Nos gana por tener **más superficie indexable que responde a búsquedas locales y que tienen fecha**. Son unas 63.000 URLs frente a nuestras ~22.500, y más de 11.600 son **páginas de tiendas y municipios** («Mercadona cerca de mí», «Lidl en Galar: horario»). Nosotros no tenemos ninguna página de ese tipo. Ese es el hueco que explica «mercadona cerca de mí» y «lidl horario hoy».

Donde ellos son débiles, nosotros somos fuertes:

| | RadarSuper | QuéFalta |
|---|---|---|
| Cadenas con precios online | 5 (Mercadona, Carrefour, Dia, Alcampo, Ahorramás) | **21** |
| Lidl | Solo folleto. Su propia web dice: «Lidl no publica precios en su web desde junio de 2026» | **Precios por tienda** (sync local) |
| Cataluña (Bonpreu, bonÀrea, Condis, Caprabo, Ametller, Plusfresc, Sorli) | Nada con precio. `/folletos/bonpreu` devuelve «Folleto no encontrado» | **Las 7**, con nombres en catalán |
| Precio por zona o tienda | Precio nacional de la web, también en las fichas de tienda | Zonas de Dia (48), CP de Carrefour, tienda de Lidl, almacén de Mercadona |
| Idioma catalán | No | Sí (`/ca/`) |
| App de lista compartida en tiempo real | No (su app es de escaneo y folletos) | Sí, es el producto |
| Marca en redes | `sameAs: []`, sin perfiles enlazados | TikTok con carruseles de 2,1k likes |

**La estrategia no es copiarles.** Hay que montar la misma «superficie local con fecha», pero con lo único que ellos no pueden poner: **21 cadenas, Lidl con precio, Cataluña completa y precio de la zona del usuario**.

---

## 2. Cómo funciona RadarSuper (radiografía)

### 2.1 Tamaño por tipo de página (sitemaps del 27-11-2026)

| Sitemap | URLs | Qué es |
|---|---|---|
| `sitemap-products/0…11.xml` | ~50.000 (12 × ~4.500) | Fichas de producto de 7 cadenas |
| `sitemap-stores.xml` | **11.606** | Directorio de tiendas: cadena → provincia → municipio → tienda |
| `sitemap-noticias.xml` + `news-sitemap.xml` | 730 | «Noticias» redactadas por IA (aperturas, bajadas, reduflación) |
| `sitemap-folletos.xml` | 313 | Folletos por cadena **y por provincia** |
| `sitemap-static.xml` | 223 | 51 `/precios/<básico>`, 67 recetas, 24 guías, festivos, rankings |
| `sitemap-categories.xml` | 195 | Categorías por cadena |
| cartas / menús | 46 | Cartas de restaurantes (KFC, Telepizza…) y menús semanales |
| pt / fr / dk / de | ? | Están saltando a otros países |

Desglose del directorio de tiendas (hojas = fichas de tienda):

| Cadena | Provincias | Municipios | Tiendas |
|---|---|---|---|
| Dia `/d` | 50 | 1.136 | 2.468 |
| Mercadona `/m` | 51 | 688 | 1.520 |
| Carrefour `/c` | 48 | 627 | 1.522 |
| Lidl `/l` | 52 | 471 | 780 |
| Aldi `/a` | 48 | 373 | 551 |
| Alcampo `/al` | 45 | 235 | 542 |
| Ahorramás `/am` | 6 | 87 | 299 |

### 2.2 Las plantillas que les funcionan

**Página de cadena (`/m`)**
- Title: «**Mercadona cerca de mí** · Tiendas Mercadona en España». H1: «Mercadona cerca de ti».
- Es la keyword exacta en el title. Debajo, comunidades y provincias con el número de tiendas.

**Página de municipio (`/m/madrid/madrid`, `/l/navarra/galar`)**
- Title: «Lidl en Galar: 1 tienda y su horario», «Mercadona en Madrid: 85 tiendas y sus horarios».
- Contenido: lista de tiendas con horario, el folleto regional vigente, otras cadenas del municipio con su distancia, «Domingo y festivo en Galar» (qué abre el próximo domingo y el próximo festivo local) y «¿Dónde sale más barata la cesta básica en Galar?».
- **Hasta un municipio de una sola tienda tiene texto propio y con fecha.** Esa es la clave del long tail.

**Ficha de tienda**
- Title: «Mercadona San Sebastián de los Reyes — C/ Isla de la Palma: horario, dirección y ofertas».
- Meta: «…dirección, horario y teléfono (**comprobados el 23 de noviembre de 2026**)».
- Horario semanal, teléfono, parking, enlace a Google Maps, 6 precios de básicos, otras cadenas a X m a pie, fuente («directorio oficial de tiendas de Mercadona, leído una vez al mes») y «¿Ves algo mal? Escríbenos».
- Datos estructurados: `GroceryStore` (dirección, geo, teléfono, marca, parking), `FAQPage` y `BreadcrumbList`.

**Festivos (`/supermercados-abiertos/8-de-diciembre`)**
- «3 de 7 cadenas han publicado su horario el 8 de diciembre de 2026: abre Alcampo; cierran Mercadona y Día».
- Tabla por cadena con fuente y fecha de lectura, y el recuento de tiendas que cierran («1.363 de sus 1.547 tiendas»).
- Una página por festivo: 6-dic, 8-dic, Nochebuena, Navidad, Nochevieja, Año Nuevo y Reyes. **Son las búsquedas «¿abre Mercadona hoy?» que hoy se llevan los periódicos** (OKDiario, El Español, esdiario…).

**Precio de un básico (`/precios/aceite-de-oliva`)**
- Title: «Precio aceite de oliva **hoy (27 nov)**: desde 3,35 €/L». Fecha del día en el title y «392 precios analizados en 6 cadenas».
- 14 apartados: histórico, formatos, marca blanca contra marca, cuándo comprar, glosario y metodología. Es lo mismo que nuestro `/precios/`, pero con mucha más profundidad y actualizado cada día.

**Ranking por ciudad (`/supermercado-mas-barato/barcelona`)**
- Solo 4 cadenas en Barcelona (Mercadona, Dia, Alcampo, Carrefour). **No aparecen Bonpreu, Condis, Consum, Caprabo, bonÀrea ni Lidl.** Es la página más fácil de superar de todo su sitio.

### 2.3 Señales de confianza (E-E-A-T)
- Persona real con nombre, foto y cargo en el `Organization` del JSON-LD, más una dietista-nutricionista con página de equipo.
- Páginas `/metodologia`, `/como-hacemos-radarsuper`, `/sobre-nosotros`, `/sobre-mi` y `/contacto`.
- Cada página automática termina con «Ficha generada automáticamente… con la supervisión de [fundador]».
- Fuente y fecha de lectura en todos los datos.

### 2.4 Otras piezas
- **Noticias**: 730 artículos con news-sitemap (pensados para Google Discover y Noticias). En la portada se ve que la mayoría son **aperturas de tiendas** («Aldi abrirá el miércoles 2 de diciembre…»), que salen del diff del directorio de tiendas.
- Asistente de chat («Pregúntale a nuestro asistente»), recetas con coste por ración, menús, mapa de tiendas, «Radar de tu súper», índice de precios e inflación.
- Planes Free / Plus 3,99 € / Pro 9,99 €, con «Pago seguro mediante Stripe (**próximamente**)»: todavía no cobran.
- Producto B2B para nutricionistas (`/radar-nutri/alternativa-a-…`).

### 2.5 Sus debilidades
1. **Cobertura de precios estrecha**: 5 cadenas con precio. En Cataluña, Canarias (Hiperdino), Galicia (Gadis/Froiz solo folleto), País Vasco y Comunidad Valenciana (Consum) su comparación es pobre.
2. **Lidl sin precios**, y lo dicen en la página de la cadena. Es justo la cadena del «lidl horario hoy».
3. **Precios nacionales** incluso en la ficha de cada tienda («En esta tienda pueden variar»). No es precio de la tienda.
4. **Se nota la automatización**: la respuesta del FAQ de horario sale en inglés de máquina («Mo 09:00-21:30 · Tu 09:00-21:30…»), y en Galar escriben «no abre ninguna de las 1 tiendas».
5. **Noticias escritas por IA a escala**: hoy les trae tráfico, pero es exactamente lo que persigue la política de «scaled content abuse» de Google. Es un riesgo para todo su dominio en una actualización del algoritmo.
6. **Se dispersan**: otros 4 países, cartas de KFC, software para nutricionistas.
7. **Sin catalán** y sin presencia en redes (`sameAs` vacío).
8. Páginas pesadas (~200–240 KB de HTML) con publicidad.

---

## 3. Dónde estamos nosotros (quefalta.es hoy)

### Fortalezas
- **21 cadenas con catálogo y precio**, incluidas las regionales que nadie más tiene. En `/precios/` ya salimos con «21 cadenas · hasta 26 % de diferencia».
- **Precio por zona** de verdad (CP → zona en Dia/Carrefour, tienda de Lidl, almacén de Mercadona). Es la diferencia de fondo frente a su «precio nacional».
- **Lidl con precio por tienda**: ningún otro comparador lo tiene ahora.
- **Catalán nativo** (`/ca/`), con Bonpreu, bonÀrea y Mercadona `lang=ca`.
- **Fichas de marca blanca en 19 cadenas** (bbadaad, 26-11). Ya está probado que es la palanca: el 23-11 pasamos de 10,5k a 18–22k impresiones al día al indexar las de Mercadona.
- **La app es el producto** (lista compartida en tiempo real, despensa, grupos). La web capta y la app retiene. RadarSuper no tiene esa retención.
- **Marca en redes** (TikTok/Instagram con contenido que funciona).

### Debilidades
1. **Cero páginas locales**: ni tiendas, ni municipios, ni horarios, ni festivos. Es la debilidad principal y la causa directa de lo que preguntas.
2. **Fechas viejas a la vista**: `/supermercados/mercadona/`, `/supermercados/lidl/` y `/supermercados/` dicen «Actualizado el **16 de octubre** de 2026». Ellos ponen la fecha de hoy en el title. Con una búsqueda que lleva «hoy», eso pesa.
3. **Profundidad de `/precios/<básico>`**: tenemos 32 básicos (ellos 51) y menos apartados por página. Nos sobra materia prima (21 cadenas e histórico de `catalog_price_changes`).
4. **Señales de autoría débiles**: no hay una persona ni una página de metodología enlazada desde las páginas de datos. Sale «QuéFalta» como organización sin más.
5. **Incoherencia en el texto**: la página de Mercadona dice «Gratis y **sin anuncios**» y la web lleva AdSense. Si se refiere a la app, hay que decirlo así («La app es gratis y sin anuncios»).
6. **211 títulos duplicados** sin resolver desde la fase 1.
7. **Techo del build estático**: 4–6 min y 1,1 GB de `dist` con ~22.500 URLs. Añadir 15–20k páginas de tiendas en el mismo build estático de Amplify no aguanta bien (ver §6).
8. El blog (50 artículos) sigue en borrador y `noindex`.

---

## 4. Las keywords locales: qué hay detrás

| Familia | Ejemplos | Quién gana hoy | Qué necesitamos |
|---|---|---|---|
| **«X cerca de mí»** | mercadona cerca de mí, lidl cerca de mí, supermercado cerca de mí | Arriba, el *local pack* de Google Maps (eso lo gana la ficha de Google Business de cada tienda, no nosotros). Debajo, los localizadores de las cadenas y RadarSuper | Página de cadena con la keyword en el title + directorio provincia → municipio → tienda |
| **«X en <municipio>»** | mercadona sabadell, lidl en galar, dia terrassa | Localizadores y directorios. Aquí es donde RadarSuper saca más volumen sumado | Página de municipio con datos únicos |
| **«X horario hoy»** | lidl horario hoy, ¿abre mercadona hoy?, horario mercadona domingo | Prensa (OKDiario, El Español…) y RadarSuper | Ficha de tienda con «abierto ahora» + página por festivo nacional, autonómico y local |
| **«supermercados abiertos <fecha>»** | supermercados abiertos 8 de diciembre, abiertos 26 de diciembre (Sant Esteve) | Prensa y RadarSuper (solo festivos nacionales) | Una página por festivo + **festivos autonómicos y locales** (Sant Esteve, Diada, Sant Joan, fiestas mayores), que ellos no cubren |
| **«supermercado más barato en <ciudad>»** | más barato barcelona, súper más barato girona | RadarSuper con 4 cadenas | **Ranking con todas las cadenas de la zona** |

Lo que hay que tener presente:
- **El *local pack* no se gana con la web.** Lo que se gana es el bloque orgánico de debajo y, sobre todo, **el long tail de municipio** («mercadona vilanova i la geltrú horario»), que es donde están los ~11.600 aciertos de RadarSuper.
- Las consultas con «hoy» premian **la fecha visible y que el dato sea correcto el mismo día**: abierto o cerrado ahora, el próximo festivo y la fecha de la última comprobación.
- Son búsquedas de **poca intención de compra** en sí mismas. Valen por el volumen y porque **la ficha de tienda se convierte en la entrada a la app** («Haz la lista de este Mercadona con sus precios»). Ese es el puente que RadarSuper no tiene.

---

## 5. Plan de mejoras (por prioridad)

### P0. Directorio de tiendas con horario (el núcleo)

**Estructura de URL** (mantiene nuestra jerarquía `/supermercados/`):
```
/supermercados/mercadona/tiendas/                            ← "Mercadona cerca de mí"
/supermercados/mercadona/tiendas/barcelona/                   ← provincia
/supermercados/mercadona/tiendas/barcelona/sabadell/          ← municipio
/supermercados/mercadona/tiendas/barcelona/sabadell/<calle>/  ← tienda
/ca/supermercats/mercadona/botigues/…                         ← catalán
```

**Datos**: una tabla `stores` común (chain, id, nombre, calle, CP, municipio, provincia, CCAA, lat/lon, teléfono, horario semanal en JSON, excepciones por fecha, parking, `source_url`, `checked_at`) que se rellena con el localizador oficial de cada cadena:
- **Lidl: ya lo tenemos** (`scripts/lib/lidl-stores.mjs` → `lidl_stores`, con lat/lon y CP). Falta el horario: comprobar si el directorio lo trae en `openingHours`.
- Mercadona, Dia, Carrefour, Aldi, Alcampo, Consum, Eroski/Caprabo, Bonpreu/Esclat, Condis, bonÀrea, Ametller, Plusfresc, Sorli, Gadis, Froiz, Hiperdino, Ahorramás y BM: hay que hacer un sondeo de cada localizador. Se empieza por los 6 de más volumen (Mercadona, Lidl, Dia, Carrefour, Aldi, Consum) y **los catalanes, donde no hay competencia**.
- Refresco diario donde la fuente solo publique unos días de horario (Mercadona: 7 días; ya implementado en `stores` / `store_hours`, 27-11-2026). Para las demás cadenas, decidir según lo que publique cada localizador.
- No se copia nada de RadarSuper: solo fuentes oficiales, y se cita la fuente en la página.

**Qué lleva cada ficha de tienda que ellos no pueden poner**
1. **«Abierto ahora / cierra a las 21:30»**, calculado al compilar para el día y reforzado con JS en el navegador. Además, horario semanal, festivos próximos de **esa** localidad, teléfono, parking y enlace a Maps.
2. **Precios de esa tienda o zona**: el CP de la tienda se pasa por nuestro mapeo (almacén de Mercadona, zona de Dia, tienda de Lidl). En lugar de «precios de la web nacional» ponemos «precios de este Lidl» y las ofertas de esta semana de su zona.
3. **«Otras cadenas a menos de 1 km» con precio**: «Este Mercadona está a 400 m de un Bonpreu y un Lidl. Con 13 básicos, aquí sale X € más barato en…». Es la comparación local que solo nosotros tenemos entera.
4. **CTA a la app con la tienda ya elegida**: «Haz la lista de este súper con sus precios» → deep link con la tienda o el CP.
5. JSON-LD `GroceryStore` con `openingHoursSpecification` (bien hecho, en días de schema y no «Mo 09:00»), `geo`, `telephone`, `brand`, `BreadcrumbList` y un FAQ en **español natural**.

**Página de municipio** («Supermercados en Sabadell»): todas las cadenas con tienda, un mapa estático, **qué abre el domingo y el próximo festivo local**, la **cesta más barata del municipio con todas las cadenas presentes** y los folletos vigentes de la zona. Es mejor que la suya porque la suya va por cadena (`/l/navarra/galar`) y repite contenido.

**Control de calidad**: `noindex` en municipios con una sola tienda **y** sin otra cadena ni festivo propio que contar (ellos lo indexan todo, y eso es riesgo de contenido escaso). Hay que probar la sintaxis del horario y usar plantillas en plural correcto («1 tienda», no «las 1 tiendas»).

### P0. Festivos y «¿abre hoy?»
- `/supermercados/abiertos/<festivo>/` para los nacionales, pero sobre todo **autonómicos y locales**: Sant Esteve (26-12), Diada, Sant Joan, Mercè, Pilar, 9 d'Octubre y Día de Canarias. RadarSuper solo cubre los nacionales y en castellano, así que en catalán no tienen nada.
- Por cada cadena: qué ha publicado, la fuente, la fecha de lectura y cuántas tiendas abren o cierran (sale de la tabla `stores`).
- Calendario de festivos: el del BOE para los nacionales, los diarios oficiales de cada CCAA para los autonómicos y los ayuntamientos para los locales (empezar por las capitales y municipios de más de 50k habitantes).
- **Urgente por calendario**: el 6 y el 8 de diciembre, Navidad y Sant Esteve están a 1–4 semanas. Una página de festivos con 21 cadenas, publicada **antes del 3 de diciembre**, puede captar ya esta temporada aunque el directorio de tiendas aún no esté.

### P1. Atacar Cataluña y Lidl, donde no hay competencia
- `/supermercado-mas-barato/<ciudad>/` para las capitales de provincia y ciudades grandes, **con todas las cadenas de la zona**: Barcelona con Bonpreu, Condis, Consum, Caprabo, Lidl, bonÀrea, Ametller, Plusfresc, Mercadona, Dia, Carrefour, Alcampo, Aldi… Es un golpe directo a su página de 4 cadenas. Con versión `/ca/`.
- **Lidl**: decidir qué parte de los precios por tienda se muestra públicamente en la web, más allá de las 938 fichas de marca propia. «Precios Lidl» es una búsqueda que ellos han dejado abierta. Hay que medirlo contra el modelo Plus (Lidl es Plus en la app): por ejemplo, la web muestra el precio y la app aporta la lista por tienda y las alertas.
- Folletos por provincia (`/supermercados/<cadena>/ofertas/<provincia>/`) **solo** donde la cadena tenga ediciones regionales reales (Lidl, Aldi, Dia, Carrefour, Gadis, Consum). Ellos tienen 313 de estas URLs.

### P1. Frescura y profundidad de lo que ya tenemos
- **Fecha real en cada página de datos**. Hay que quitar el «Actualizado el 16 de octubre» si los precios son de esta semana: o se lee del último sync, o se borra. En `/precios/<básico>` va la fecha en el title, como ellos («Precio leche entera hoy (27 nov): desde 0,78 €/l en 21 súpers»), con recompilación diaria del comparador si el pipeline lo aguanta.
- Llevar `/precios/` de 32 a ~60 básicos, con histórico (de `catalog_price_changes`), marca blanca contra marca, formato que compensa, el más barato **por comunidad** y metodología.
- Gráfico de histórico de precio en las fichas de producto (ellos lo tienen: «Histórico de precios», «Tendencia estacional»).
- Resolver los 211 títulos duplicados.

### P1. Confianza (E-E-A-T)
- Página «Quiénes somos / Cómo hacemos QuéFalta» con el responsable real (nombre, foto, por qué existe la app) y `Person` en el JSON-LD de `Organization`, más `sameAs` a TikTok, Instagram y las fichas de la App Store y Google Play.
- Página `/metodologia/` (de dónde sale cada precio, cada cuánto se lee, qué es «precio de tu zona») enlazada desde cada bloque de datos.
- «¿Ves un dato mal? Avísanos» en las fichas de tienda y de producto.
- Corregir «Gratis y sin anuncios» → «La app es gratis y sin anuncios».

### P2. Contenido con fecha, sin fábrica de IA
- **No copiar las 730 noticias generadas.** Mejor una pieza semanal hecha con datos propios: «Bajadas de la semana en Mercadona/Lidl» (ya la hacemos en vídeo para TikTok, así que se reutiliza el guion y los datos). Y «Aperturas de la semana», que sale del diff de la tabla `stores` cuando exista: esa es su fuente de noticias, y para nosotros sale gratis del directorio.
- Un **índice mensual QuéFalta** («La cesta en 21 súpers, noviembre») con nota de prensa a medios catalanes y regionales (La Vanguardia, Ara, El Periódico, Levante, Canarias7). Es lo que consigue enlaces, y los enlaces son lo que da autoridad a 20.000 páginas nuevas.
- Sacar del borrador el blog «Economía explicada» por tandas, empezando por los artículos que enlazan a datos propios.

### P3. Lo que no merece la pena perseguir
- Otros países, cartas de restaurantes, software para nutricionistas o chat IA en la web. Nos dispersaría igual que a ellos.
- Competir por el *local pack* de Google Maps: es de las cadenas.

---

## 6. Arquitectura: cómo meter ~20.000 páginas de tiendas

El build estático ya tarda 4–6 min y ocupa 1,1 GB. Hay tres opciones:

1. **Recomendada: build propio para el directorio.** Las páginas de tiendas y municipios se generan en un paso aparte, que solo se recompila cuando cambia la tabla `stores` (mensual) o el calendario de festivos. Los precios y el «abierto ahora» de la ficha se refrescan con un JSON pequeño por zona, como ya hacemos en `ofertas/datos.json.js`. Así el build diario de precios no crece.
2. **SSR con caché** (Astro adaptador Node/Lambda en Amplify) para `/tiendas/**`. Es más flexible, pero cambia el modelo de hosting y sus costes. Ya hay experiencia con SSR Node en QueFalta-Datos.
3. Todo en el build actual: lo más simple, pero lo peor a medio plazo.

En cualquiera de los casos, el HTML tiene que llevar el horario, la dirección y los precios: nada pintado solo en el navegador (ya pasó con el catálogo).

---

## 7. Hoja de ruta propuesta

| Semana | Entregable | Por qué ahora |
|---|---|---|
| 1 (antes del 3-dic) | Páginas de festivos: 6-dic, 8-dic, 24/25/26/31-dic, 1/6-ene, con las 21 cadenas y Sant Esteve en catalán | Pico de búsquedas inminente |
| 1 | Fechas reales en las páginas de cadena, el arreglo de «sin anuncios» y la página de metodología y quiénes somos | Arreglos rápidos y baratos |
| 2–3 | Tabla `stores` + scrapers de Mercadona, Lidl (ampliar) y Dia + plantillas de cadena, provincia, municipio y tienda en un build aparte | El núcleo de «cerca de mí» y «horario» |
| 3–4 | Catalanes (Bonpreu/Esclat, Condis, Caprabo, bonÀrea, Ametller, Plusfresc, Sorli) + Consum, Carrefour y Aldi | Territorio sin competencia |
| 4–5 | `/supermercado-mas-barato/<ciudad>/` con todas las cadenas, en es y ca | Superar su página de 4 cadenas |
| 5–6 | `/precios/` a ~60 básicos con fecha en el title e histórico + histórico en las fichas | Profundidad y frescura |
| Continuo | Pieza semanal de bajadas y aperturas + índice mensual con nota de prensa | Autoridad y enlaces |

**Cómo medirlo** (Search Console, comparando 28 días contra los 28 anteriores):
- Impresiones y clics de las consultas que contienen «cerca de», «horario», «abre», «abierto» y «festivo».
- Páginas indexadas de `/tiendas/` frente a las enviadas, y las que acaban en «Rastreada: actualmente sin indexar», que es la señal de contenido escaso.
- Clics a la app desde las fichas de tienda (evento de GA4 en el CTA).
- Antes de empezar: **autorizar Ahrefs o Similarweb** (`/mcp`) para tener el volumen real de «mercadona cerca de mí» y «lidl horario hoy» y la visibilidad estimada de radarsuper.com, y repetir este análisis con números.

---

## 8. Riesgos

- **Contenido escaso a escala**: 20.000 plantillas casi iguales pueden no indexarse, o perjudicar al dominio. Para evitarlo, cada página tiene que llevar datos propios (precio de la zona, cadenas cercanas, festivos locales) y hay que poner `noindex` en las que no aporten nada.
- **Horarios incorrectos**: un usuario que se encuentra la tienda cerrada pierde la confianza. Hay que mostrar la fecha de comprobación, la fuente y el botón «avísanos», y recomprobar las excepciones en las semanas de festivo.
- **Términos de uso de los localizadores**: son datos de hecho públicos, pero hay que leer a un ritmo bajo e identificarse como lo hacemos con OFF.
- **Coste del build y del hosting** (ver §6).
- **Canibalizar la app** si la web enseña todo lo de Plus (Lidl). Hay que decidir explícitamente qué queda libre.
