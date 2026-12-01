# Auditoría de fichas de producto indexables por supermercado

Fecha: 01-12-2026

## Qué se ha medido

- **Catálogo:** productos con `published = true` en Supabase, hoy.
- **Publicado:** URL `/producto/<súper>/<id>/` del sitemap en vivo de quefalta.es (commit `ce93fda`).
- **Local:** fichas `/supermercados/<cadena>/p/<slug>/` de la compilación `dist/` de hoy a las 15:36 (sin commit).
- **Indexable:** en el sitemap, sin `noindex` y con canónica propia. No dice si Google la ha indexado (no se ha consultado Search Console).

## Resumen

| | Publicado | Local |
|---|---:|---:|
| Fichas en castellano | 22.405 | 27.910 |
| Fichas en catalán | 0 | 4.755 |
| Imágenes en el sitemap | 22.404 | **0** |
| Cobertura del catálogo (229.023 productos) | 9,8 % | 12,2 % |

## Por supermercado

| Súper | Catálogo | Publicado | Local | Cobertura local | Comparación EAN | Alternativas | Catalán |
|---|---:|---:|---:|---:|---:|---:|---:|
| Lidl | 2.688 | 935 | 1.993 | 74,1 % | 0 | 1.993 | 0 |
| Mercadona | 6.459 | 1.639 | 3.869 | 59,9 % | 165 | 3.704 | 1.897 |
| Aldi | 2.890 | 725 | 849 | 29,4 % | 0 | 849 | 0 |
| Ametller | 3.387 | 764 | 875 | 25,8 % | 195 | 680 | 875 |
| Carrefour | 36.002 | 6.234 | 6.652 | 18,5 % | 4.637 | 2.015 | 0 |
| BM | 10.956 | 1.886 | 1.946 | 17,8 % | 1.169 | 777 | 0 |
| Consum | 11.203 | 1.627 | 1.749 | 15,6 % | 658 | 1.091 | 0 |
| Alcampo | 16.195 | 2.028 | 2.252 | 13,9 % | 964 | 1.288 | 0 |
| Caprabo | 12.087 | 1.312 | 1.567 | 13,0 % | 0 | 1.567 | 0 |
| Dia | 7.374 | 760 | 943 | 12,8 % | 0 | 943 | 0 |
| Ahorramás | 7.629 | 651 | 711 | 9,3 % | 0 | 711 | 0 |
| Eroski | 21.786 | 1.578 | 1.899 | 8,7 % | 0 | 1.899 | 0 |
| Froiz | 6.700 | 507 | 555 | 8,3 % | 0 | 555 | 0 |
| Condis | 7.844 | 460 | 531 | 6,8 % | 0 | 531 | 531 |
| Bonpreu i Esclat | 21.550 | 1.097 | 1.289 | 6,0 % | 0 | 1.289 | 1.289 |
| Sorli | 9.598 | 125 | 142 | 1,5 % | 0 | 142 | 142 |
| El Jamón | 7.140 | 57 | 67 | 0,9 % | 0 | 67 | 0 |
| Plusfresc | 8.124 | 20 | 21 | 0,3 % | 0 | 21 | 21 |
| bonÀrea | 3.214 | 0 | 0 | 0 % | 0 | 0 | 0 |
| Gadis | 11.144 | 0 | 0 | 0 % | 0 | 0 | 0 |
| HiperDino | 15.053 | 0 | 0 | 0 % | 0 | 0 | 0 |
| **Total** | **229.023** | **22.405** | **27.910** | **12,2 %** | **7.788** | **20.122** | **4.755** |

«Comparación EAN» = ficha con el mismo producto en varias cadenas (`AggregateOffer`). «Alternativas» = ficha con un solo precio (marca propia o catálogo completo).
La tabla `hipercor_products` (15.561) queda fuera: no está en la web.

## Salud técnica

| Comprobación | Resultado |
|---|---|
| Fichas del sitemap local sin HTML | 0 |
| Con `noindex` | 0 |
| Canónica distinta de su URL | 0 |
| Sin schema `Product` | 0 |
| Sin imagen en el schema | 1 (Froiz) |
| Títulos duplicados dentro de una cadena (es) | 0 |
| Productos con ficha ya retirados del catálogo | 0 |
| Fichas sin ningún enlace interno | 1 (Mercadona) |
| Fichas sin enlace desde páginas de súper o categoría | 1.666 (Mercadona 902, Lidl 310, BM 241, Carrefour 148, Consum 65) |
| URL publicadas sin redirección en local | 3 (`mercadona/11561`, `bm/80086`, `bm/80089`) |
| Muestra en producción (hasta 8 por cadena): 200, indexable, canónica | 144 de 144 |
| Títulos de más de 65 caracteres (es) | 24.194 (87 %) |

## Hallazgos

### 1. El sitemap local perdía todas las imágenes (CORREGIDO el 01-12, falta recompilar)

`productImage()` en `astro.config.mjs` buscaba un JSON-LD con `@type: Product` en la raíz. La ficha nueva lo anida en `ItemPage.mainEntity` (`src/lib/fichaSeo.js`). Resultado en `dist/`: 0 entradas `<image:loc>` frente a 22.404 en producción.

Corregido: `productImage()` mira también `mainEntity`. Pasada la función por el HTML de `dist/`, encuentra la foto en 27.909 de 27.910 fichas en castellano (la que falta no tiene foto) y en las 4.755 en catalán. `scripts/check-seo.mjs` falla ahora si una ficha con foto no la declara en el sitemap. El sitemap de `dist/` sigue sin imágenes porque es anterior al arreglo.

**Verificado en compilación completa** (01-12, 16:52, 90.703 páginas): 27.913 de 27.914 fichas en castellano y las 4.755 en catalán llevan imagen en el sitemap, y `check-seo.mjs` termina sin errores (60.865 URL). Las tablas de arriba son de la compilación anterior; la nueva varía en unas pocas fichas (BM +2, Mercadona +2, Carrefour +1, Condis −1).

### 2. Tres cadenas sin ninguna ficha

- **HiperDino:** 3.482 productos comparten EAN con otras cadenas, pero se publica una ficha por EAN y siempre gana otra con datos más completos. No tiene marca propia en `OWN_BRANDS` ni columna `brand` rellena.
- **bonÀrea:** sin EAN ni marca. Tiene 2.794 productos con ingredientes o nutrición.
- **Gadis:** sin EAN, sin ingredientes y sin entrada en `OWN_BRANDS`.

### 3. El diseño «una ficha por EAN» deja sin página a miles de productos

Sin URL propia porque la ficha de su EAN está en otra cadena: Consum 3.804, BM 3.608, HiperDino 3.482, Carrefour 649, Mercadona 369, Alcampo 315, Ametller 270. Aparecen en la comparación de otra ficha, pero no responden a «<producto> <cadena>».

### 4. Mercadona se queda en el 60 % pese a ir con catálogo completo

2.220 productos no tienen alternativa parecida ni ingredientes o nutrición (solo 142 de 6.459 tienen alguno en BD). Guardar esos datos en el sync es la vía para cubrirlos. En Lidl quedan 695 por el mismo motivo.

### 5. Mayor margen de crecimiento: ampliar `FULL_CATALOG_STORES`

Productos sin ficha, que no comparten EAN con una ficha existente y tienen la columna de ingredientes o nutrición rellena (cota aproximada, sin contar los que entrarían solo por tener alternativas):

| Cadena | Candidatos |
|---|---:|
| Alcampo | 10.686 |
| Caprabo | 6.603 |
| Carrefour | 5.318 |
| Plusfresc | 4.917 |
| Dia | 4.161 |
| Condis | 4.130 |
| Eroski | 3.184 |
| bonÀrea | 2.794 |
| BM | 2.208 |
| Ametller | 1.858 |
| Bonpreu i Esclat | 724 |
| **Total** | **46.583** |

La compilación ya tiene unas 90.000 páginas: conviene ampliar por tandas y vigilar tiempo y tamaño en Amplify.

## Orden propuesto

1. ~~Arreglar las imágenes del sitemap~~ (hecho).
2. Publicar el trabajo local (+5.505 fichas en castellano y 4.755 en catalán).
3. Ampliar el catálogo completo por tandas: Alcampo, Caprabo y Dia primero, mirando Search Console entre tandas.
4. Dar salida a HiperDino, bonÀrea y Gadis.
5. Acortar títulos (la prueba A/B de `/precios/` aún no se ha leído) y enlazar desde categorías las 1.666 fichas que no lo están.
