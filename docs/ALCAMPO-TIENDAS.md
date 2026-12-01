# Directorio de tiendas Alcampo

Implementado el 30-11-2026 con las plantillas y estilos comunes de Mercadona:
cadena, provincia, municipio y establecimiento. No se incluyen teléfonos en la
importación, los snapshots, las fichas, las FAQ ni los datos estructurados.

## Fuente y selección

- Localizador oficial: https://store-locator.bckts.are.external.alcampo.es/
- Su `js/config.js` anuncia el buscador público de Woosmap. Se extrae la clave
  pública sin ejecutar JavaScript remoto. No se guarda la clave ni la URL con ella.
- Se recorre toda la paginación, comprobando número de página, tamaño, total de
  páginas, indicador de última página e identidades únicas. Una paginación
  incompleta o cambiante aborta la sincronización antes de escribir.
- Lectura inicial: 574 registros. Se publican 495 tiendas de alimentación en
  214 municipios y 45 provincias. Se excluyen 48 gasolineras, 7 enseñas sin
  confirmar, 2 municipios contradictorios y 22 registros con identidad duplicada
  o ambigua. No equivale al número total de tiendas de la compañía.
- Los duplicados se detectan por dirección normalizada y CP, o coordenadas
  exactas. Se apartan todos los registros del grupo; no se elige uno arbitrario.
- Las enseñas antiguas, los registros «Occidente» y otros nombres sin confirmar
  no se publican. La calle Sau, CP 08202, con municipio Barcelona, queda pendiente
  de revisar. También se aparta el registro con «Asturias» como localidad.
- Las localidades Los Cristianos y La Laguna se agrupan en los municipios
  Arona y San Cristóbal de La Laguna. CP y nombres se limpian de espacios.
- Todos los registros publicados tienen coordenadas. Los cuatro de Canarias
  usan `Atlantic/Canary`, corrigiendo la zona peninsular publicada en origen.
- No se deduce el formato del prefijo `hip`/`sup`: la clasificación de origen
  resulta contradictoria. Solo «Mi Alcampo» se etiqueta como proximidad.
- Aparcamiento, comida preparada, servicios y fecha de inauguración quedan sin
  confirmar. Las categorías de Google de la fuente no se convierten en servicios.

## Horarios

Se utiliza `opening_hours` de la fuente; no se guarda el estado calculado
`open_now`. Semántica documentada por el proveedor:
https://developers.woosmap.com/products/stores-api/concepts/opening-hours/

1. Cierre temporal inclusivo por fechas, si existe.
2. Excepción explícita del día: horario o cierre.
3. Horario semanal del día o su regla `default`.
4. Día ausente en una semana configurada: cierre habitual, según Woosmap.
5. Semana completamente vacía: desconocido. No convertirla en siete cierres.

Los festivos nacionales y autonómicos se consultan en un calendario local por
comunidad, extraído de las tablas BOE 2026 y 2027. Sin excepción fechada, no se
extiende la semana habitual a estos días. Se mantienen también las festividades
nacionales que caen en domingo y, de forma conservadora, las insulares dentro
de su provincia, el 17 de junio en Lleida y Sant Esteve en Cataluña/Baleares.
Los festivos locales y las vísperas pueden alterar el horario; la página lo explica.

Fuentes del calendario:
- https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-21667
- https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-21254

`node scripts/build-alcampo-holidays.mjs` regenera el JSON revisado. Verifica
el nombre y orden de las 19 columnas y el recuento anual de días por comunidad.
Antes de 2028 habrá que incorporar su calendario; sin un año conocido no se
inventan aperturas semanales y el control de cobertura impide publicar un vacío.

Se generan fechas desde el lunes de la semana actual hasta 41 días después de
la lectura. Se admiten dos tramos, medianoche y cierres después de medianoche.
Los horarios semanales llevan `WEEKLY`; las excepciones, `SPECIAL`. Los cierres
temporales llevan `TEMPORARY_CLOSING`. Las excepciones históricas ajenas a la
ventana no se conservan en `hours_text`.

La importación final inicial contiene 17.379 fechas, 471 de ellas excepciones
explícitas. Hay 19 tiendas publicables sin horarios. Se muestran sin inventarlos.
La configuración `weeklyOnly` mantiene textos prudentes y evita publicar el
calendario mixto como un horario confirmado por fecha en JSON-LD.

## Sincronización y operación

No hay migración: se usan las tablas existentes `stores` y `store_hours`.
Credenciales desde el `.env.local` existente del repositorio móvil; no se copian.

```powershell
# Prueba de lectura y validación; no escribe en Supabase.
./scripts/run-alcampo-stores-sync.ps1 -DryRun

# Importar y verificar tiendas/horarios.
./scripts/run-alcampo-stores-sync.ps1
```

Tarea Windows activa: **QueFalta - Sync Tiendas Alcampo**, cada lunes a las
08:00 (hora local de Madrid). Primera ejecución programada: 07-12-2026.
Usa el principal y los ajustes de la tarea de Sorli, con ventana oculta.
`register-alcampo-stores-sync.ps1` se niega a sustituir una tarea existente.

Controles antes de escribir: mínimo 450 tiendas, caída máxima del 2 % respecto
al directorio anterior, máximo 2 % de identidades retiradas, horarios en al menos
el 90 % de tiendas, fuente no anterior a tres días y ningún contacto retenido.
Una regla de horario, estado o formato incompatible aborta antes de escribir.
Tras los upserts se retiran horarios obsoletos y tiendas desaparecidas,
exclusivamente de Alcampo; se verifican identidades, fechas, país y teléfonos NULL.
La escritura por lotes no es transaccional: si hay un fallo intermedio, repetir.

Variables opcionales: `DRY_RUN`, `MIN_STORES`, `HORIZON_DAYS` (7–60),
`INPUT_FILE`, `SNAPSHOT_FILE`, `OUTPUT_FILE`. Los snapshots sanitizados se
aceptan solo para la fecha actual y la misma fuente. Nunca contienen `contact`.
Los informes de exclusión incluyen el ID y la razón para facilitar su revisión.

Las páginas se generan en la compilación habitual de la web. El calendario ya
consulta los horarios públicos en el navegador y se actualiza al cambiar de semana.
Los cambios de direcciones, altas, bajas y recuentos necesitan recompilar.
La sincronización de tiendas no falsea `catalog_sync_status` ni despliega código.
La publicación del código y la compilación general siguen el flujo existente.

## Validación realizada

- 11 pruebas de transformación: contactos, excepciones, festivos por comunidad,
  semanas vacías, cierres temporales, tramos partidos, duplicados, Canarias,
  fuente antigua, pérdida de cobertura y paginación repetida.
- Verificación independiente en Supabase: 495 tiendas, cero teléfonos y cero
  contactos en metadatos; 17.379 fechas y zona canaria correcta.
- Compilación de las plantillas reales: 755 páginas de Alcampo (495 tiendas,
  214 municipios, 45 provincias y portada), además del índice de supermercados.
- `check-alcampo-tiendas.mjs`: enlaces, canonical, mapas, calendario, sitemap,
  cuatro tiendas canarias, 19 sin horarios, excepciones y ausencia de teléfonos.
- `check-alcampo-browser.mjs`: cuatro niveles a 1440/390 px, sin desbordamientos
  ni errores JavaScript. Capturas en `outputs/alcampo-review/`.
- Regresión del calendario compartido: `check-tiendas-semana.mjs`.

```powershell
node --test scripts/lib/alcampo-stores.test.mjs
node scripts/build-alcampo-tiendas.mjs
node scripts/check-alcampo-tiendas.mjs
node scripts/check-alcampo-browser.mjs
```

La compilación de validación escribe en `dist-alcampo/` y usa copias en
`outputs/alcampo-validation/`. Solo genera rutas Alcampo y conserva las otras
cadenas con datos para los cruces de proximidad. Omite, **solo en la copia de
validación**, las cadenas sin filas públicas (Aldi en la primera ejecución).
No se ha realizado una compilación completa del sitio ni un despliegue.
