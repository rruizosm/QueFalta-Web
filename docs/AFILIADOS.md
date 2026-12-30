# Afiliación: enlaces, medición y comprobación

Todo se configura en `src/data/afiliados.js`, menos la barra bajo el menú (Supabase) y los productos de Amazon (`src/data/cocina.js`).
La afiliación nunca toca precios, orden ni ganador del comparador.

## Carrefour (Awin)

1. Awin → Herramientas → **Link Builder**. Anunciante: Carrefour (25399).
2. Destino: la página de Carrefour que quieras. **Click Ref**: la clave de la tabla, igual letra por letra.
3. Copia el enlace **largo** (`https://www.awin1.com/cread.php?…`) sin cambiar nada y pégalo en `AWIN_LINKS`.
4. Ábrelo en una ventana privada. El destino recomendado es `https://www.carrefour.es/supermercado` (probado el 30-12-2026: carga bien con un enlace del Link Builder). Algunas promociones de Awin con ese destino dieron error 503; si pasa, genera otro hacia la portada.
5. `npm run afiliados:check`. Un enlace de otro anunciante o con otro clickref también detiene el build.

| Clave y clickref | Dónde sale | Si está vacío |
|---|---|---|
| `lista-cesta` | «Comprar esta lista en Carrefour», en la lista y en comparar cesta. Sale siempre, y si Carrefour es más caro dice cuánto | no hay botón |
| `ficha-producto` | «Completa la compra online en Carrefour», en la ficha | sale como texto, sin enlace |
| `blog-compra-semanal` | artículo «Compra semanal en Carrefour» | no hay botón |
| `blog-dias-on` | artículo Días ON (acaba el 31-12-2026) | usa el urlTracking de la API, sin tocar |
| `perfil-social` | `/carrefour/` | no hay botón |
| `perfil-social-<nombre>` | `/carrefour/?c=<nombre>`, una por campaña | usa `perfil-social` |

- **Promoción nueva en el blog:** añade `blog-<promo>` a `AWIN_LINKS` y pon `superficie="blog-<promo>"` en su `<PromoCarrefour>`. Un enlace por artículo.
- **Cupón de `/carrefour/`:** `CUPON_CARREFOUR`. Solo se ve con `verificado: true` y dentro de fechas.
- **Barra bajo el menú:** genera un enlace con clickref `barra-web` y pégalo en `href` de la fila `id = 1` de `site_promo_bar` (Supabase).
- **Botón «Ver en Carrefour» de la ficha:** su enlace viene del feed de productos y no se toca. Por eso esos clics llegan **sin clickref**. Pregunta a Awin si el feed se puede descargar con uno; si viene en el enlace, la web lo respeta.

### Comprobar que llega el clickref

1. Publica, abre la página y pulsa el botón.
2. En la URL del botón tiene que verse `clickref=<clave>`.
3. En Awin, busca el informe que desglosa por **Click Ref** y filtra por Carrefour y la fecha. Los clics pueden tardar en aparecer.
4. En GA4: evento `affiliate_click`, dimensión `link_location`. Usa las mismas claves (`barra-web` para la barra). GA4 solo cuenta a quien acepta la analítica: saldrán menos clics que en Awin.

## Amazon

- Todos los enlaces usan el ID `quefalta-21`.
- **PENDIENTE: medir por superficie.** No se ha añadido ningún subtag, porque no está confirmado que tu cuenta lo admita. La vía segura es crear IDs de seguimiento adicionales en Amazon Afiliados (Gestionar IDs de seguimiento), por ejemplo uno para `/cocina/` y otro para la portada. Cuando existan, se añaden en `amazonUrl()`.
- Mientras tanto, GA4 separa `cocina`, `cocina-objetivo` y `portada-cocina` en `link_location`, y el ASIN en `item_id`.
- Para comprobarlo en Amazon: informe de ganancias o de clics, filtrado por ID de seguimiento.

### Productos por elegir

El 30-12-2026 se quitaron las 14 búsquedas genéricas. Amazon.es no se pudo consultar desde la herramienta, así que no se añadió ningún ASIN sin comprobar. Huecos con más sentido, entre 30 y 80 €:

- olla de cocción lenta
- olla a presión
- packs grandes no perecederos: pastillas de lavavajillas, detergente, papel higiénico (compara antes el precio por unidad con el del súper)

Para añadir uno: resultado no patrocinado, buena nota con muchas reseñas, disponible y vendido o enviado por Amazon. Copia el ASIN de la ficha y añade una línea en `COCINA_BASE`. Sin precios. Imagen solo de SiteStripe o de la Creators API (`cocina-imagenes.json`).
