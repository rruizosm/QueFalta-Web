# Tiendas Gadis

Directorio en `/supermercados/gadis/tiendas/`, con las plantillas comunes y las
tablas `stores` / `store_hours` (`chain = 'gadis'`). No necesitó migración.

## Fuente

- Lista: `https://www.gadis.es/sitemap.xml`, URLs `/centros/<slug>-<id>` en
  castellano. 227 fichas el 30-11-2026.
- Ficha: JSON-LD `GroceryStore` (nombre, dirección, CP, localidad, provincia,
  coordenadas y teléfono) y HTML (semana, «Fechas y horarios especiales» y
  servicios). El horario del JSON-LD se ignora: algunas fichas arrastran veranos
  caducados.
- Solo Galicia y Castilla y León; el localizador no incluye otras marcas del
  grupo.

El [aviso legal de gadis.es](https://www.gadis.es/aviso-legal) exige permiso
escrito para reproducir contenido y para enlazar su web. El 30-11-2026 se decidió
publicar el directorio asumiendo esa restricción. No se usan sus fotos.

## Normalización

- `external_id`: número final de la URL. `format`: `hipermercado` si el nombre
  lleva «HIPER», si no `supermercado`.
- Teléfono a 9 dígitos; se guarda como en Mercadona y la web no lo muestra.
- Localidades en mayúsculas o abreviadas se corrigen (`CITIES` y `capitalize` en
  `scripts/lib/gadis-stores.mjs`); la provincia sale del código postal.
- `has_parking` y `has_ready_meals`: `true` si la ficha lo indica, si no `null`.
- «Reparto a domicilio» y «Recogida en tienda» salen en todas las fichas: no se
  guardan.
- `opened_on` y `status`: Gadis no los publica.

## Horarios

Desde el lunes de la semana en curso y 42 días:

1. Una fecha especial publicada manda (`special_code = 'SPECIAL'`).
2. Festivo nacional o autonómico sin fecha especial: sin fila (calendario
   `scripts/data/alcampo-holidays.json`).
3. Domingo «Cerrado» posterior a la última fecha especial de toda la cadena: sin
   fila, porque la apertura puede no estar anunciada.
4. El resto sale de la semana habitual (`WEEKLY`).

Gadis suele anunciar unas cuatro semanas, así que la sincronización es semanal.

## Operación

```powershell
node --test scripts/lib/gadis-stores.test.mjs
powershell -ExecutionPolicy Bypass -File scripts/run-gadis-stores-sync.ps1 -DryRun
powershell -ExecutionPolicy Bypass -File scripts/run-gadis-stores-sync.ps1
```

Tarea de Windows `QueFalta - Sync Tiendas Gadis`, lunes 08:10
(`scripts/register-gadis-stores-sync.ps1`). Registros en `scripts/logs/`.

El sync no escribe nada si hay menos de 220 tiendas, caen más del 3 % de las
publicadas, o aparece una ficha, un horario, una fecha o un servicio que no sabe
leer. Un servicio nuevo se añade en `SERVICES` y en `SERVICIOS`
(`src/data/tiendasCadenas.js`).
