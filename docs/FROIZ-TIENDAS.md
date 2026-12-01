# Tiendas y horarios de Froiz

`scripts/sync-froiz-stores.mjs` lee `https://localizador.froiz.com/` y escribe
las tiendas Froiz de España en `stores` y un horario por fecha en `store_hours`
(`chain = 'froiz'`). No necesita migraciones. Es independiente del sync del
catálogo (`MercaAppMobile/scripts/sync-froiz.mjs`).

## Ejecutar

Prueba sin escribir:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/run-froiz-stores-sync.ps1 -DryRun
```

Sin `-DryRun` escribe en Supabase. Deja un log en `scripts/logs/`. Pruebas:
`node --test scripts/lib/froiz-stores.test.mjs`.

La tarea de Windows «QueFalta - Sync Tiendas Froiz» lo ejecuta los lunes a las
06:35 (si el PC estaba apagado, al volver a estar disponible).

Variables: `MIN_STORES` (225), `HORIZON_DAYS` (42, entre 14 y 90), `KEEP_DAYS`
(60), `OUTPUT_FILE` (guarda el resultado en JSON).

## Fuente

| Recurso | Contenido |
|---|---|
| `/api/stores?all=true` | `hydra:member`: `codEnt`, `codSubent`, `country`, `address`, `locality`, `postalCode`, `province`, `phone`, `lat`, `lng`, `hasParking`, `hasDelivery`, `isOnlineEnabled`, `isOpenOnSunday` y horas de mañana y tarde, de lunes a sábado y del domingo |
| `/api/store-types.json` | «`codEnt`-`codSubent`» → `hipermercado`, `supermercado` o `cash_carry` |

`/api/cash-carry.json` (mayoristas, sin horario) no se usa.

## Reglas

- Solo España. Portugal y los Cash & Carry quedan fuera.
- `external_id` = `codEnt-codSubent`.
- `LOCATION_FIXES`: Pinto (sin coordenadas), Alcobendas y Fisterra (mal
  situadas), geolocalizadas por dirección en CartoCiudad (© Instituto
  Geográfico Nacional, CC BY 4.0; la web debe atribuirlo). Se aplican solo
  mientras no cambien la dirección ni el valor publicado. Fisterra usa el número
  65 porque el 67 no figura.
- La localidad se guarda como la publica Froiz; los nombres de municipio se
  ajustan en la web.
- `services`: `entrega_a_domicilio` y `compra_online`. No se publican platos
  preparados, fecha de apertura ni página por tienda.

## Horarios generados

- El horario de mañana y tarde vale de lunes a sábado; `00:00`–`00:00` significa
  que no hay tramo.
- Filas desde el lunes de la semana hasta `HORIZON_DAYS` días después de hoy,
  con `special_code = 'WEEKLY'`.
- Sin fila: festivos nacionales y autonómicos
  (`scripts/data/alcampo-holidays.json`, del BOE) y domingos de diciembre de las
  tiendas que no abren en domingo.
- El resto de domingos de esas tiendas figura cerrado. Es una deducción.
- No se conocen los festivos locales ni los cierres temporales: esos días
  muestran el horario semanal.

## Web

La entrada `froiz` de `src/data/tiendasCadenas.js` genera
`/supermercados/froiz/tiendas/` y sus páginas de provincia, municipio y tienda
(muestra teléfono y servicios; mínimo 225 tiendas). Allí están también los
renombres de municipios (`MUNICIPIO_RENOMBRES.froiz`) y los alias para cruzar
con otras cadenas. La compilación falla si menos del 90 % de las tiendas tiene
horario futuro.

Froiz publica algunos códigos postales genéricos o ajenos al municipio
(Valdemoro 28000, Ponferrada 24000, Xinzo de Limia 32000, Zamora 49000, Ribeira
15175, entre otros). Se muestran tal cual; las coordenadas son las publicadas.

Para compilar en otra carpeta hace falta un fichero de configuración que fije
`outDir` y `QF_OUT_DIR` a la vez: la variable sola no mueve la salida y el
sitemap sale mal (incluye páginas `noindex`).

## Guardarraíles

No escribe si hay menos de `MIN_STORES` tiendas o menos del 98 % de las
publicadas, si se rechaza más del 2 % de las fichas, si más del 3 % no tiene
coordenadas u horario legible, si más del 5 % no tiene formato o si menos del
95 % tiene horario desde hoy. La escritura no es transaccional: si falla a
medias, repetir la ejecución.
