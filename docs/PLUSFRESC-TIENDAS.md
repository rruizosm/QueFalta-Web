# Directorio de tiendas Plusfresc

Implementación del 30-11-2026. Reutiliza el diseño y las rutas de Mercadona:
cadena → provincia → municipio → ficha, desde
`/supermercados/plusfresc/tiendas/`. Usa `stores` y `store_hours` sin cambiar el
esquema ni las políticas de acceso. Los centros de catálogo/reparto no se
interpretan como el inventario de tiendas físicas.

## Fuente e identidad

El JavaScript del localizador oficial
`https://www.plusfresc.cat/es/localiza-tu-super/` consulta:

- `https://www.plusfresc.cat/wp-json/plusfresc-api/v1/shops`
- `https://www.plusfresc.cat/wp-json/plusfresc-api/v1/shop-details/{shop_id}`

Se conserva `shop_id` como texto, incluidos ceros iniciales y valores
alfanuméricos. Se exige una ficha coherente en nombre y dirección para cada ID.
La fuente anuncia 93 establecimientos: Lleida 75, Barcelona 12, Tarragona 4 y
Zaragoza 2. Incluye Sunka, que conserva su propia enseña (`format=sunka`).

Se separan dirección, CP, municipio y provincia a partir de las líneas y del CP,
sin depender de una posición fija. Se normalizan variantes como La Seu, Pobla
Segur y Vilafortuny(Cambrils, y se conservan los nombres oficiales de tienda.
Parking, carnicería, pescadería y wifi proceden de indicadores explícitos.
Comida preparada, apertura y estado temporal quedan desconocidos.

## Coordenadas contradictorias

Las tiendas `01` (Plaça la Sal) y `A8` (Dalmau) publican el mismo punto para
direcciones diferentes. Se conservan las coordenadas originales en la tabla
para trazabilidad, con `hours_text.coordinates_unverified=true`. Cualquier
consumidor de estas filas debe respetar ese indicador antes de utilizar el punto.
El cargador web convierte ambos puntos a coordenadas desconocidas: muestra
mapas buscados por dirección, omite `GeoCoordinates` y no calcula distancias.
No se corrigen ni se geocodifican automáticamente. La detección se repite en
cada carga; nuevas coincidencias se marcan igual.

## Horarios parciales

`hours_text.original` guarda el texto de la fuente con espacios normalizados.
Una franja como `9.00h-21.00h` no permite deducir días de apertura y no genera
filas. Solo los días nombrados expresamente se expanden como horario habitual
(`WEEKLY`), incluidos dos tramos y cierres explícitos. No se utiliza el gráfico
de afluencia como calendario. Se omiten festivos nacionales y autonómicos
conocidos, reutilizando el calendario 2026/2027 de Caprabo (Aragón también para
Zaragoza); el 26 de diciembre se omite conservadoramente en Cataluña. Fuera de
los años soportados no se generan fechas. Festivos locales y vísperas no están
confirmados, como se indica en las páginas.

La tienda `21` publica `9.00h-210.00h`: se conserva el original, se marca
`needs_review` y se muestra un aviso, sin corregirlo por suposición. Los
horarios que no se puedan interpretar quedan desconocidos. Las FAQ y el JSON-LD
no convierten textos parciales en calendarios confirmados.

`partialHours` permite cargar este directorio exigiendo el texto original de
todas las tiendas, en lugar del umbral general del 90 % con fechas futuras.
Las demás cadenas mantienen ese umbral. El teléfono se muestra solo para
Plusfresc (`showPhone`), como enlace para llamar y como `telephone` en JSON-LD.

## Sincronización

Desde `quefalta-web`:

```powershell
$env:DRY_RUN='1'
$env:OUTPUT_FILE='outputs/plusfresc/directory.json'
node --env-file=../MercaAppMobile/.env.local scripts/sync-plusfresc-stores.mjs
Remove-Item Env:DRY_RUN
node --env-file=../MercaAppMobile/.env.local scripts/sync-plusfresc-stores.mjs
```

Requiere `SUPABASE_URL` o `EXPO_PUBLIC_SUPABASE_URL` y
`SUPABASE_SERVICE_ROLE` para escribir. El dry run no escribe en Supabase.
Opciones: `MIN_STORES=90`, `HORIZON_DAYS=42` (7–60). Las descargas públicas
usan tres peticiones simultáneas y reintentos limitados. Las fichas completas
del mismo día se guardan en `outputs/plusfresc/source.json` para reanudar una
carga fallida. Para forzar una descarga nueva el mismo día, renombrar esa caché.
No se guardan correos ni estadísticas de ocupación. `source_date` es la fecha
de consulta; no representa una fecha de edición anunciada por Plusfresc.

La carga aborta si falta cualquier ficha, hay IDs duplicados, menos de 90
tiendas o desaparece más del 2 % de los IDs publicados. Solo escribe en
`chain=plusfresc`. Primero carga tiendas y horarios; después retira tiendas y
horarios antiguos de esa cadena y verifica IDs, fechas y recuentos. No es una
transacción global: repetir la ejecución repara una interrupción.

Ejecutar diariamente y recompilar el sitio mantiene las fechas y los enlaces
actualizados. No se crea una tarea programada ni se despliega la web.

## Validación

```powershell
node --test scripts/lib/plusfresc-stores.test.mjs
node scripts/check-tiendas-semana.mjs
node scripts/check-plusfresc-pages.mjs
node scripts/check-plusfresc-browser.mjs
node scripts/build-plusfresc-tiendas.mjs
node scripts/check-plusfresc-build.mjs
```

El renderizador comprueba las cuatro plantillas reales, canonical, enlaces,
JSON-LD, teléfonos, texto original, Sunka y ausencia de puntos contradictorios.
Incluye Mercadona en las lecturas para comprobar el cruce entre cadenas sin
cargar todo el catálogo. El script de build genera un sitio aislado en
`dist-plusfresc/`, con las plantillas reales y el índice de supermercados.
El navegador revisa escritorio y móvil, horarios partidos, el texto erróneo y
el mapa por dirección. Las salidas de revisión quedan en
`outputs/plusfresc-review/`.

## Resultado de la carga y las comprobaciones

Carga real verificada el 30-11-2026: 93 tiendas en 61 municipios y 4 provincias,
con 93 teléfonos y 19 aparcamientos anunciados. 15 tiendas tienen algún día
explícito normalizado: 374 filas `WEEKLY` entre el 30-11-2026 y el 10-01-2027.
Las otras 78 conservan su horario original sin atribuirlo a días no anunciados.
Los dos puntos contradictorios y el horario inválido `21` siguen señalados.

Nueve pruebas del importador y las comprobaciones compartidas de calendario
correctas. Las 159 páginas del directorio se han renderizado, incluyendo una
regresión de la ficha Mercadona. Chromium revisó ocho rutas a 1440 y 390 px sin
errores JavaScript ni desbordamientos; revisadas visualmente la portada de
escritorio y la ficha móvil con mapa por dirección. El mapa externo no había
terminado de pintar en la captura; sus enlaces usan la dirección de la tienda.
Compilación Astro aislada correcta: 160 páginas contando el índice de
supermercados. No se ha compilado todo el catálogo ni desplegado la web.
