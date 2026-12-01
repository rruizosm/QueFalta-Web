# Directorio de tiendas de El Jamón

Implementado y cargado en Supabase el 30-11-2026. Reutiliza las plantillas y el
diseño de Mercadona: cadena → provincia → localidad → ficha, bajo
`/supermercados/eljamon/tiendas/`. Sin migraciones de esquema. Pendiente de
publicación de la web; la carga de datos no despliega las páginas.

## Fuente y alcance

- [Página oficial](https://www.supermercadoseljamon.com/localiza-tu-tienda).
- [Localizador enlazado mediante iframe](https://portal.supermercadoseljamon.com/Localizador/).
- Consulta pública que usa su mapa: POST a `wp-admin/admin-ajax.php`, acción
  `make_search_request`. Se interpreta el JSON de `var locations`, sin ejecutar JS.
- La categoría El Jamón solo devuelve 170 registros y no es el inventario completo.
  Se consulta el mapa sin filtro, con centro en Lepe y radio de 1.000 km, y se
  contrasta el conjunto de identidades con la misma consulta a 500 km.
- Resultado revisado: 368 registros. Se excluyen 10 de la categoría Maxico
  aunque el nombre visible diga El Jamón, dos Cash Lepe y una tienda con aviso
  explícito de cierre definitivo. La categoría Maxico devuelve 11 registros,
  incluido uno de esos Cash Lepe; se evitan dobles recuentos.
- Se publican **355 tiendas en siete provincias y 125 localidades**:
  Huelva 115, Sevilla 88, Córdoba 75, Cádiz 51, Málaga 17, Granada 7 y Jaén 2.
  Este recuento es del directorio revisado, no de todas las tiendas del grupo.

Se conservan los núcleos de población publicados (La Antilla, Islantilla,
El Rompido, etc.); no se asigna un municipio administrativo a partir del CP.
Se normalizan algunas grafías y nombres abreviados inequívocos para evitar
dividir una misma localidad, por ejemplo Lucena/Lucena de Córdoba y Valverde.

## Identidad y persistencia

La fuente no devuelve ID ni enlace individual. `external_id` es
`addr_` + 24 caracteres de SHA-256 de CP y dirección normalizados, como en Condis.
Es independiente del orden, teléfono y coordenadas. Si desaparece una identidad
publicada, la carga se detiene antes de escribir y exige reconciliación explícita.
No se realizan emparejamientos aproximados de direcciones.

`stores` usa `chain='eljamon'` y guarda dirección, CP, localidad, provincia,
coordenadas oficiales, fuente, fecha y horario original en `hours_text`.
No se publican teléfonos ni se atribuyen servicios o aparcamiento sin datos.
Las coordenadas repetidas se marcan como no verificadas y el consumidor usa
la dirección para el mapa sin calcular distancias con esos puntos.

## Horarios

Se han cargado **11.295 filas en `store_hours`**, desde 30-11-2026 hasta
10-01-2027. Se generan 42 días por delante solo para días expresamente publicados.
El código `WEEKLY` distingue las horas habituales de una apertura confirmada.
Se admiten dos franjas y horarios distintos en sábado y domingo. Un domingo
omitido queda sin fila; nunca significa cerrado.

Los festivos nacionales y autonómicos de 2026/2027 quedan sin apertura confirmada,
incluidos los domingos cuya festividad se traslada al lunes. Referencia:
[calendario de la Junta de Andalucía](https://www.juntadeandalucia.es/temas/trabajar/relaciones/calendario.html),
Decretos 101/2025 y 84/2026. Los años desconocidos se dejan sin horario; habrá que
ampliar el calendario antes de 2028. Los festivos locales y las vísperas pueden
variar y se advierte en la página. Un calendario laboral no determina aperturas
comerciales.

Casos especiales conservados:

- La Antilla, Avda. Islantilla / CC Islantilla local B7: `temp_closed`, sin fecha
  de reapertura; filas `TEMPORARY_CLOSING` durante el horizonte consultado.
- Lebrija, Virgen de Consolación 59: sin horario. Ficha de ubicación con aviso y
  calendario desconocido; no se excluye la tienda ni se inventan horas.
- Córdoba, Libertador Hidalgo Costilla 2: se conserva la semana inusual publicada,
  con apertura únicamente el jueves por la mañana y cierres expresos los demás días.
- Sevilla, Fernández de Ribera 40: excluida por cierre definitivo, que prevalece
  sobre el otro aviso de temporada.

El JSON-LD no afirma aperturas fechadas para esta cadena. Las páginas conservan
el texto original de cada horario. Los productos y precios enlazados son de la
tienda online de referencia y pueden diferir del establecimiento físico.

## Sincronización

Prueba con fuente oficial sin escribir en Supabase:

```powershell
node scripts/sync-eljamon-stores.mjs
powershell.exe -NoProfile -File scripts/run-eljamon-stores-sync.ps1 -DryRun
```

Actualización con las credenciales locales existentes:

```powershell
powershell.exe -NoProfile -File scripts/run-eljamon-stores-sync.ps1
```

El script Node exige `DRY_RUN=0` para publicar; el lanzador establece ese valor
cuando no se pasa `-DryRun`. Las credenciales no se copian ni se incluyen en los
artefactos. `MIN_STORES` tiene un mínimo de 340 y `HORIZON_DAYS` admite 7–60 días
(42 por defecto). Una pérdida importante de horarios o inconsistencias de la
fuente bloquean la publicación antes de escribir.

La limpieza queda restringida a `chain='eljamon'` y sucede después de los upserts.
Se preserva el histórico reciente y se eliminan futuros horarios obsoletos.
El script comprueba IDs, fecha y número de horarios guardados tras publicar.
Los snapshots normalizados se guardan en `outputs/eljamon/`, sin teléfonos.

**No se ha registrado una tarea recurrente**. El lanzador está probado y listo
para incorporarlo a la programación de directorios; conviene ejecutarlo al menos
semanalmente para mantener horarios, cierres y horizonte al día. Una actualización
de datos sirve al calendario en el navegador; altas, bajas, metadatos y nuevas
rutas requieren además recompilar y publicar la web.

## Verificación

```powershell
node --test scripts/lib/eljamon-stores.test.mjs
node scripts/check-eljamon-pages.mjs
node scripts/build-eljamon-tiendas.mjs
node scripts/check-eljamon-build.mjs
node scripts/check-eljamon-browser.mjs
```

Las verificaciones de render y build utilizan los datos públicos de El Jamón y
Mercadona en copias aisladas de las plantillas reales; no exigen completar las
cargas de otras cadenas que están en desarrollo en el espacio compartido.
Se generan 488 páginas de directorio (355 fichas, 125 localidades, siete
provincias y raíz). La compilación incluye además `/supermercados/` y comprueba
su enlace al directorio. De las 488 páginas, 444 son indexables y están presentes
en el sitemap; las demás conservan la regla común de noindex para localidades
con una sola tienda sin otra cadena en el mismo municipio/localidad.

Se revisan canonical, JSON-LD, enlaces internos, ausencia de teléfonos y servicios
inventados, franjas partidas, cierre temporal, horario ausente, domingos y
festivos. La comprobación de Mercadona conserva su schema de apertura existente.
Chromium comprueba ocho rutas a 1.440 y 390 px y guarda capturas en
`outputs/eljamon-review/`; también verifica FAQ y cambio de semana en un festivo.
No se ha ejecutado la compilación completa de todos los catálogos ni se ha
realizado un despliegue.
