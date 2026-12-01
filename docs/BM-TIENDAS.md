# Directorio de tiendas BM

Implementado el 30-11-2026 con las plantillas compartidas de Mercadona:
directorio → provincia → municipio → ficha. Entrada: `/supermercados/bm/tiendas/`.
No se ha desplegado la web.

## Datos y alcance

Fuente: https://www.bmsupermercados.es/buscador-tiendas.htm y sus fichas
`https://www.bmsupermercados.es/tienda-<id>.htm`. Se analizan HTML y JSON sin
ejecutar JavaScript del sitio ni cargar Google Maps para extraer coordenadas.

Primera carga: 346 tiendas, 147 localidades publicadas, 10 provincias y 2.421
filas de horario. Incluye BM Shop (42), Urban (171), Complet (131), Rapid (1)
y una ficha BM sin formato explícito. No se importan sedes logísticas ni
contextos de venta online como establecimientos físicos.

`bm_locations` y `bm_postal_locations` conservan su función de resolver el
catálogo online. No se modifican ni se relacionan automáticamente con las
fichas físicas: sus códigos pueden identificar zonas de entrega/recogida.
Los productos enlazados se explican como precios de una zona de referencia.

`stores` recibe `chain=bm`, ID de ficha oficial, nombre, formato, dirección,
CP, municipio, provincia, coordenadas, servicios y fecha/fuente. No requiere
cambios de esquema. No se guardan teléfonos ni se muestran en HTML o JSON-LD.
Parking y platos preparados solo son `true` cuando se anuncian; ausencia es
desconocido (`null`). Las secciones no identifican servicios adicionales.

## Calendario

El orden observado en las fichas directas empieza por el día de consulta y
continúa seis días; las versiones indexadas muestran otros días iniciales y
algunas horas distintas. Se interpreta como calendario móvil, no como horario
semanal repetible. El importador exige exactamente siete días consecutivos
empezando por el día actual de Europe/Madrid; aborta si cambia esa estructura
o si cruza medianoche durante la descarga.

Las fechas se asignan a partir del orden, porque el HTML no incluye fechas
explícitas. Solo se guardan los siete días observados, con código `PUBLISHED`.
Los cierres entre semana no se proyectan a semanas posteriores. Se conserva
la tabla original y su resumen en `hours_text`, sin teléfonos. Un valor vacío
no genera fila. Se admiten dos tramos por día. No se anuncian festivos como
confirmados ni se emiten `OpeningHoursSpecification` con fechas inferidas.
Las etiquetas y FAQ usan «horario publicado» / «calendario publicado».

Casos particulares:

- ID 14138, Txerloia 8, Azkoitia: CP oficial erróneo `29720` corregido a
  `20720`, condicionado a ID, municipio y coordenadas. Se guarda el CP original
  y la referencia de contraste de la misma calle:
  https://www.setaldegroup.com/es/contacto/.
- ID 14541, Santa Clara 8, Santander: tabla vacía, resumen explícito
  `LUN-SAB: 09:00 - 14:30/17:00 - 21:00`. Solo se usan esos seis días, dentro
  del horizonte de siete días. Domingo desconocido. Un texto sin días explícitos
  no se extiende a toda la semana.

## Sincronización

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/run-bm-stores-sync.ps1 -DryRun
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/run-bm-stores-sync.ps1
```

El runner utiliza el `.env.local` existente del backend, sin copiar claves.
`DRY_RUN=1` descarga, normaliza y valida sin escribir en Supabase. Los archivos
locales `outputs/bm/source.json` y `directory.json` contienen solo datos
públicos normalizados. Caché de descarga máxima: diez minutos, del mismo día.

Todas las escrituras y limpiezas se limitan a `chain=bm`. Antes de escribir se
descarga y valida el directorio completo: mínimo 340 tiendas, caída máxima del
2 %, identidades únicas, coordenadas válidas, días ordenados y al menos un
horario para el 90 % de tiendas. Nuevos servicios o textos de horario no
interpretables abortan la carga para revisión.

Se cargan tiendas y horas mediante upsert; después se retiran horas futuras
obsoletas y tiendas ausentes. Se verifican IDs, teléfonos y todos los campos
de horarios contra Supabase. No es una transacción global: ante interrupción
se repite el sync. Las fechas históricas se retienen hasta sesenta días.

Tarea Windows `QueFalta - Sync Tiendas BM`: diaria, 07:50, zona del equipo
`Romance Standard Time` (Madrid). Registro reproducible:
`scripts/register-bm-stores-sync.ps1`; no sustituye tareas existentes.
Los logs van en `scripts/logs/bm-stores-*.log`. El equipo debe estar disponible
para ejecutar la tarea. No despliega ni recompila la web. La ficha refresca
el calendario desde la API pública; los recuentos, nuevas rutas, FAQ y HTML
estático se actualizan al recompilar/publicar la web.

## Validación

```powershell
node --test scripts/lib/bm-stores.test.mjs
node scripts/check-tiendas-semana.mjs
node scripts/check-bm-pages.mjs
node scripts/check-bm-browser.mjs
node scripts/build-bm-tiendas.mjs
node scripts/check-bm-build.mjs
```

Se renderizan las 504 rutas contra la API pública: canonical, enlaces,
coordenadas, teléfonos, JSON-LD, ausencia de fechas inferidas en schema y
regresión Mercadona. Chromium a 1440 y 390 px comprueba los cuatro niveles,
jornada partida y las incidencias de CP/horarios, sin desbordamientos ni
errores JavaScript. Capturas en `outputs/bm-review/`.

La compilación de validación usa las plantillas reales y todos los datos de
tiendas para los cruces; genera BM y la página de supermercados en `dist-bm/`.
No sustituye una compilación completa del catálogo/productos del sitio.
