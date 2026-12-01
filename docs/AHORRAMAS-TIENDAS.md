# Tiendas de Ahorramás

Implementación del 30-11-2026. Reutiliza las plantillas de Mercadona y las tablas
existentes `stores` / `store_hours`, con `chain='ahorramas'`. Sin migración.

## Fuente y cobertura

- Localizador oficial: <https://www.ahorramas.com/encuentra-tu-tienda>.
- Se lee el JSON del atributo `data-locations`, sin ejecutar JavaScript remoto.
  El tamaño debe coincidir con `data-stores-qty`; cada ficha debe tener un enlace
  oficial inequívoco. Los IDs `codtda` se conservan como texto con ceros iniciales.
- Carga verificada: **300 tiendas, 87 municipios y 6 provincias**: Madrid 250,
  Toledo 27, Guadalajara 13, Ciudad Real 6, Cuenca 3 y Ávila 1.
- No limitar a las dos comunidades del encabezado del localizador: hay una
  tienda en Castilla y León.
- Servicios por tienda: secciones de frescos, Amazon Locker, domicilio, autocobro,
  recarga de móviles, reciclaje de cápsulas y «A comer», cuando están publicados.
  Se deduplican las etiquetas repetidas en los iconos. Aparcamiento, recarga
  eléctrica y fecha de apertura no se afirman: faltan datos confirmados.
- No se importan ni muestran teléfonos. «Listo para comer» se sustituye por
  la denominación de Ahorramás: «A comer».

## Códigos postales

El localizador no publica CP ni provincia. Se completan con el servicio oficial
de CartoCiudad (IGN), mediante la dirección más próxima a las coordenadas de la
cadena. Se guardan los resultados seleccionados y su procedencia en
`scripts/data/ahorramas-postal.json`; se omiten referencias catastrales y contactos.

Para aceptar un CP se exige: cinco cifras, coincidencia de provincia y comunidad,
municipio equivalente y dirección geocodificada a **150 m como máximo**. La única
variación municipal encontrada es «San Agustín de Guadalix» / «San Agustín del
Guadalix». Se usa el nombre municipal del IGN. La dirección y las coordenadas
siguen siendo las publicadas por Ahorramás.

Se consultaron además 63 direcciones por nombre cuando el portal más cercano
pertenecía a otra calle; las respuestas quedan en `address_check`. El buscador
puede devolver coincidencias difusas o ninguna: no se elige su primer resultado
automáticamente ni se sustituye un CP por el de una dirección lejana.

Estos CP proceden de direcciones próximas, no de una publicación postal de
Ahorramás. La web explica su procedencia y acredita CartoCiudad, © IGN,
CC BY 4.0. En `hours_text` se conserva la URL, fecha y distancia del enriquecimiento.

El cacheado está ligado a ID, dirección, municipio, comunidad y coordenadas
exactas. Una tienda nueva o modificada detiene el sync antes de escribir para
revisar su CP. Para actualizar la fuente y el enriquecimiento:

```powershell
python -X utf8 scripts/enrich-ahorramas-postal.py
```

Este comando no escribe en Supabase. Descarga los datos en
`outputs/ahorramas/source.json` y completa la caché postal. Revisar los casos
nuevos antes de ejecutar el sync. No usar un CP genérico por municipio.

## Horarios

Se conserva el texto original y sus excepciones. El parser reconoce los cinco
formatos actuales, incluidos seis horarios partidos. Un formato desconocido
detiene la carga. Hay un máximo de dos franjas por día.

- Horizonte: desde el lunes de la semana actual hasta 42 días desde hoy.
- Horario habitual: `special_code='WEEKLY'`, identificado como tal en la web.
- Excepción de fecha: `SPECIAL`, con prioridad sobre el horario habitual.
- Abierto sin horas anunciadas: `status='open'`, horas nulas.
- Domingo no mencionado: sin fila; no se transforma en un cierre.
- «Festivos con apertura» no confirma todos los festivos.
- Festivos nacionales y autonómicos del calendario BOE compartido
  (`alcampo-holidays.json`) sin excepción específica: sin fila. Un año sin
  calendario conocido tampoco se rellena con aperturas habituales.
- Las excepciones no llevan año: se asignan al año corriente dentro del
  horizonte. Solo enero/febrero pueden cruzar al año siguiente si se leen en
  noviembre/diciembre. Las fechas pasadas no se reciclan al año siguiente.
  Se comprueba la correspondencia de las excepciones etiquetadas como domingo.
- Cierres, sustituciones, servicios o formatos nuevos sin interpretar detienen
  la carga para revisión; un localizador listado no implica «abierto ahora».

La primera importación guardó **10.464 filas de horario**, incluidas 263
excepciones para 250 tiendas. Festivos locales no anunciados y cambios de última
hora pueden modificar el horario. Se omiten horarios por fecha del JSON-LD
`GroceryStore`, al combinar datos habituales con excepciones.

## Sincronización

```powershell
powershell -NoProfile -File scripts/run-ahorramas-stores-sync.ps1 -DryRun
powershell -NoProfile -File scripts/run-ahorramas-stores-sync.ps1
```

Las credenciales se leen del `.env.local` existente de la web o de MercaAppMobile.
`DRY_RUN=1` no escribe en Supabase. Variables opcionales: `MIN_STORES` (290),
`HORIZON_DAYS` (42), `INPUT_FILE`, `SNAPSHOT_FILE`, `OUTPUT_FILE`. Un snapshot de
otra fecha o fuente se rechaza. Los logs quedan en `scripts/logs/`.

Guardas: cantidad mínima, coincidencia con el total oficial, IDs/direcciones/
coordenadas sin duplicados, cobertura horaria de todas las tiendas y un máximo
del 2 % de bajas respecto al directorio publicado anterior. Toda validación
precede a las escrituras. Todas las operaciones se limitan a esta cadena.

Después de los upserts se retiran horarios futuros obsoletos, se conservan 60
días de histórico y se despublican las tiendas que desaparecen. Se verifica
cantidad e identidad de las tiendas y cantidad de horarios. La escritura REST
no es transaccional: un fallo intermedio requiere repetir la ejecución.

Registrada en Windows la tarea **QueFalta - Sync Tiendas Ahorramas**, diaria a las
**06:45 (hora local de Madrid)**, con ejecución oculta. Se creó mediante
`scripts/register-ahorramas-stores-sync.ps1`, reutilizando principal y ajustes de
la tarea de Sorli. No despliega ni recompila la web. El calendario de las fichas
consulta los datos públicos actualizados; los textos estáticos requieren build.

## Verificación y publicación

```powershell
node --test scripts/lib/ahorramas-stores.test.mjs
node scripts/check-tiendas-semana.mjs
node scripts/build-ahorramas-tiendas.mjs
node scripts/check-ahorramas-tiendas.mjs
node scripts/check-ahorramas-browser.mjs
```

La compilación enfocada usa las plantillas y cargadores reales y consulta todas
las cadenas con datos para los enlaces de proximidad. Genera 394 páginas del
directorio más `/supermercados/`: 395 páginas. La reducción de rutas solo ocurre
en la copia de validación, no en producción. Salida: `dist-ahorramas/`.

Se comprueban canonical, H1, enlaces internos, calendario, CP/coordenadas en
JSON-LD, sitemap, atribución y ausencia de teléfonos. Chromium revisa los cuatro
niveles en 1440 y 390 px sin desbordamiento ni errores JavaScript. Capturas en
`outputs/ahorramas-review/`. La carga de mapas externos depende de Google y de
la conexión; se validan sus URLs y enlaces para llegar.

La tarea se probó desde el Programador de tareas el 30-11-2026: resultado 0 y
verificación de tiendas y horarios correcta. Próxima ejecución al comprobarla:
01-12-2026 a las 06:45.

La integración y los datos están preparados. **No se ha hecho commit, push ni
despliegue**; no equivale a que las páginas estén publicadas en quefalta.es.
