# Directorio de tiendas Caprabo

Implementación del 28-11-2026. Reutiliza el diseño y los cuatro niveles de
Mercadona: cadena → provincia → municipio → ficha, en
`/supermercados/caprabo/tiendas/`.

## Fuente y alcance

- Localizador: https://www.caprabo.com/es/home/localizador-de-supermercados/index.html?tk=0
- Datos: https://www.caprabo.com/system/modules/com.caprabo.mrmmccann.caprabocom.formatters/resources/js/localizador.js
- Se extrae el JSON sin ejecutar el JavaScript remoto.
- Solo `tipo=SUPERMERCADO`, nombre que empiece por la palabra `CAPRABO` y CP español.
- Primera comprobación: 273 tiendas. Se excluyen Rapid, Aliprox, gasolinera y Andorra.
- No se guardan teléfonos ni se muestran en HTML o datos estructurados.
- Servicios, parking, comida preparada y apertura quedan desconocidos (`null`).
- Provincia a partir del CP: corrige Les Preses. Se normalizan apóstrofos,
  nombres truncados y nombres antiguos de municipios.
- Los IDs 8514 y 8708 comparten coordenadas en origen. Se mantienen sus identidades
  y direcciones oficiales; compartir coordenadas no basta para eliminar una tienda.

## Horarios

Caprabo publica la semana habitual, con dos tramos posibles, sin excepciones por
fecha. Se conserva el original en `stores.hours_text.weekly`. `store_hours`
proyecta 42 días, incluyendo desde el lunes de la semana actual, con código
`WEEKLY`. No se consideran fechas especiales ni cierres confirmados.

Un día vacío no genera filas. Los festivos nacionales y autonómicos conocidos
se omiten, sin interpretarlos como cierre. Calendarios contrastados con
BOE-A-2025-21667 y BOE-A-2026-21254 (Cataluña y Aragón, 2026 y 2027).
Se excluyen también las fechas nacionales en domingo y el 17 de junio en Lleida
por la excepción de Arán. Fuera de estos años o provincias no se proyectan horas:
hay que ampliar el calendario antes de seguir generando fechas.
Los festivos locales y vísperas no están confirmados; la web lo advierte.

Las fichas no publican `OpeningHoursSpecification` con fechas inferidas.
Los títulos, FAQ y distintivos diferencian el horario habitual de una apertura
confirmada. La ausencia de teléfono también se aplica al cargar los datos web.

## Sincronización

Desde `quefalta-web`, con Node y las variables del backend (nunca claves en el
frontend):

```powershell
$env:DRY_RUN='1'
node --env-file=../MercaAppMobile/.env.local scripts/sync-caprabo-stores.mjs
# Tras revisar la salida:
Remove-Item Env:DRY_RUN
node --env-file=../MercaAppMobile/.env.local scripts/sync-caprabo-stores.mjs
```

Requiere `SUPABASE_URL` o `EXPO_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE`
para escribir. `DRY_RUN=1` no modifica la BD. `OUTPUT_FILE` permite guardar los
datos normalizados, sin teléfonos. Opciones: `MIN_STORES=270`, `HORIZON_DAYS=42`
(7–60). Previene pérdidas superiores al 2 % respecto al directorio publicado.
Aborta ante ubicaciones inválidas, IDs duplicados, horarios incoherentes o menos
del 90 % de establecimientos con algún horario.

Las escrituras están limitadas a Caprabo y son idempotentes. Primero se cargan
tiendas y horas; después se retiran fechas obsoletas y tiendas ausentes. Verifica
IDs, enseña, ausencia de teléfonos y recuento de horarios al terminar. No es una
transacción global: una interrupción requiere repetir el sync.

Conviene ejecutarlo diariamente y recompilar para actualizar el HTML estático.
Esta implementación no crea una tarea programada ni despliega la web.

## Validación

`node scripts/check-caprabo-stores.mjs` y `node scripts/check-tiendas-semana.mjs`.

`node scripts/check-caprabo-pages.mjs` consulta la API pública y renderiza las
plantillas reales de Astro en un contenedor, sin compilar todo el catálogo.
Comprueba las 394 rutas: 273 fichas, 115 municipios, 5 provincias y el directorio,
con canonical, enlaces internos, JSON-LD y ausencia de teléfonos. Guarda vistas
locales en `outputs/caprabo-review/`. Tres tiendas no publican horas; sus fichas
conservan la ubicación y muestran la ausencia de horario.

Carga verificada en Supabase: 273 tiendas y 10.416 horarios habituales, del
23-11-2026 al 08-01-2027. Navegación cadena → provincia → municipio → ficha
comprobada en Chromium, con revisión a 1440 y 390 px, sin errores de JavaScript
ni desbordamiento horizontal móvil. No se ha ejecutado la compilación completa
del sitio ni se ha desplegado.
