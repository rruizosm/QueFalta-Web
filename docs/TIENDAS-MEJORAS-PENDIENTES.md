# Páginas de tiendas: mejoras pendientes

Análisis del 27-11-2026 frente a RadarSuper (ficha de referencia:
`radarsuper.com/m/almeria/adra/mercadona-c-cana-de-azucar-adra`). Las de prioridad
alta (1–5) ya están hechas en `/supermercados/mercadona/tiendas/`. Estas quedan
**aparcadas hasta tener el directorio de tiendas del resto de supermercados**
(tabla `stores` por `chain`), porque casi todas dependen de cruzar cadenas.

Contexto: `docs/COMPETENCIA-RADARSUPER.md` · código en `src/lib/tiendas.js`,
`src/data/tiendasCadenas.js`, `src/components/tiendas/`,
`src/pages/supermercados/[store]/tiendas/`.

**27-11-2026:** Lidl tiene ya las mismas páginas y se enlaza con Mercadona en
ficha, municipio y provincia. Para otra cadena: cargar su `chain` en `stores`,
añadirla en `tiendasCadenas.js` y revisar `MUNICIPIO_ALIAS`.

**27-11-2026:** añadido Carrefour (`formats`, `hoursNote`, `longClosureDays`).
Sus horarios son generados, pueden cerrar a las `24:00` o de madrugada y hay
tiendas sin calendario de domingos: sin fila no significa cerrado. Compilación
completa (64.648 páginas) y `check-seo` correctos con las tres cadenas.

## Ya hecho (alta)

1. H1, title y schema con «Mercadona + municipio» (`nombreTienda`).
2. Fecha de compilación en title y descripción («horario hoy (27 nov)»).
   ⚠️ Exige recompilar la web a diario.
3. `lista()` ya no parte las direcciones por la coma.
4. FAQ con hoy, domingo y festivos, con fecha en la respuesta (`fraseDia`).
5. Bloque «Domingo y festivos en <municipio>» en la ficha y el municipio (`DomingoFestivos.astro`).

## Prioridad media

### 6. Otras cadenas cerca de cada tienda
- Hoy cruzamos Mercadona y Lidl (tabla `stores`). RadarSuper muestra Lidl, Día y Carrefour
  con distancia («Lidl a 125 m a pie, Día a 859 m, Carrefour a 2,2 km en coche»).
- Necesita: syncs de directorio de Día, Carrefour, Aldi, Alcampo, Consum, etc. a
  `stores`/`store_hours`, como `MercaAppMobile/scripts/sync-mercadona-stores.mjs`.
- Al tenerlos: bloque «En <municipio> también tienes» con cadena, dirección,
  distancia en línea recta («a pie» por debajo de ~1 km, «en coche» por encima) y
  enlace a su ficha.

### 7. Enlaces internos que nunca se cortan
- «Otros Mercadona cerca»: hoy se oculta si no hay ninguno a menos de 5 km
  (`mercadonaCerca`). Mostrar siempre los 3–6 más próximos, estén donde estén.
- «Mercadona en otros municipios de <provincia>» al pie de ficha y municipio,
  con el número de tiendas de cada uno.

### 8. Párrafo propio «¿Cómo es Mercadona <municipio>?»
Texto generado con datos que ellos no tienen o no usan:
- año de apertura (`opened_on`), parking, «Listo para comer»;
- horario habitual y cuántos domingos o festivos abre en el calendario publicado;
- cuántos Mercadona hay en el municipio y a qué distancia está la otra cadena más cercana.
Objetivo: ~150–250 palabras propias por ficha, sin relleno.

### 9. Página de municipio completa («Supermercados en <municipio>»)
- Todas las cadenas con tienda en el municipio.
- Qué abre el próximo domingo y el próximo festivo, por cadena (ellos dicen «no
  tenemos el horario» de Mercadona, Carrefour y Lidl; nosotros lo tendremos por fecha).
- Cesta básica del municipio con las cadenas presentes. Usar precio de zona donde
  lo tengamos (Lidl por tienda, Dia por zona, Carrefour por comunidad, almacén de
  Mercadona) y decirlo; ellos usan el precio nacional de la web.
- Folletos vigentes de las cadenas del municipio.
- Revisar la regla de `noindex` (hoy: 1 tienda y sin Lidl) cuando haya más cadenas.

## Prioridad baja

### 10. Autoría y metodología (E-E-A-T)
- Página «Cómo hacemos QuéFalta» con responsable real y `Person` en el schema de
  `Organization`; enlazarla desde el aviso de fuente de cada ficha.
- Página `/metodologia/`: de dónde sale cada directorio, cada cuánto se lee (a diario).

### 11. Acciones rápidas y conversión
- En móvil, barra fija con Llamar, Cómo llegar y «Haz la lista de este súper».
- CTA a la app con la tienda o el CP ya elegidos (deep link) y evento de GA4.

### 12. Schema `GroceryStore` más completo
- `hasMap`, `amenityFeature` (parking, «Listo para comer»), `image` y `priceRange`.
- `@id` estable por tienda para enlazarlo desde la página de municipio.

## Al retomarlo
1. Directorios de las demás cadenas en `stores` (empezar por Día, Carrefour, Aldi
   y Consum, y las catalanas).
2. 6 y 9 (dependen del punto anterior), luego 7 y 8.
3. 10–12 en cualquier momento.
