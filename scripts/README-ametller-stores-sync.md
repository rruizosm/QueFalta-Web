# Directorio de tiendas Ametller Origen

`sync-ametller-stores.mjs` lee `/api/uberall/locations/all` y las fichas
`/api/uberall/locations/<id>` de la web oficial de Ametller. Escribe únicamente
`chain='ametller'` en las tablas existentes `stores` y `store_hours`.
No necesita migración y no modifica el catálogo de productos.

## Ejecución

```powershell
./scripts/run-ametller-stores-sync.ps1 -DryRun
./scripts/run-ametller-stores-sync.ps1
node --test scripts/lib/ametller-stores.test.mjs
node scripts/check-ametller-tiendas.mjs
```

El lanzador busca las credenciales en `.env.local` de esta web y, si no existe,
en `../MercaAppMobile/.env.local`, igual que los demás syncs de tiendas. Usa
`SUPABASE_URL` o `EXPO_PUBLIC_SUPABASE_URL`, y `SUPABASE_SERVICE_ROLE`. Nunca
imprime las credenciales. Los logs quedan en `scripts/logs/` (ignorados por git).
La implementación vive junto a la web que consume este directorio.

Variables opcionales: `DRY_RUN=1`, `MIN_STORES=140`, `HORIZON_DAYS=42` (14–60),
`OUTPUT_FILE=ruta` (solo directorio normalizado; sin datos de contacto).

## Reglas

- Solo tiendas de España. Excluye los aparcamientos independientes y Andorra.
- No guarda teléfonos: `phone` se escribe siempre como `null`, también en
  actualizaciones. No persiste respuestas sin procesar, correos ni móviles.
- Direcciones y coordenadas oficiales; provincia validada por código postal.
- Las fichas individuales aportan los servicios que faltan en el listado.
  No anunciar un servicio no equivale a carecer de él: aparcamiento desconocido
  queda `null`. Comida preparada usa el atributo específico de la tienda.
- Calendario desde el lunes de la semana de ejecución durante 42 días. Las
  excepciones publicadas prevalecen y se conservan hasta 180 días por delante.
  Los domingos omitidos se interpretan como cerrados, como hace el localizador
  oficial; otros días omitidos quedan sin fila. Un día anunciado abierto sin
  horas se conserva con horas nulas.
- El cierre temporal explícito prevalece sobre el horario hasta la reapertura.
  `endDate` no es fecha de cierre; `dateCreated` no es fecha de apertura.
- Se detiene antes de escribir si falla una ficha, hay IDs repetidos, campos
  inválidos, servicios desconocidos o el número de tiendas cae por debajo de
  140 o del 98 % del recuento publicado anterior.
- Tras cargar ambos conjuntos retira las fechas futuras que hayan desaparecido,
  conserva 60 días de histórico y despublica las tiendas retiradas. Solo Ametller.
  La carga por lotes no es transaccional; tras un fallo intermedio se puede repetir.

Frecuencia registrada: semanal, lunes a las 07:40, hora local de Madrid. Se debe
regenerar y publicar la web para actualizar los textos y resúmenes estáticos;
el calendario de la ficha también consulta los datos públicos al cambiar de semana.

La web reutiliza provincia → municipio → tienda, mapas, cercanía, precios básicos,
migas y datos estructurados de las otras cadenas. Ametller declara `phone: false`
y `checkFrequency: 'semanalmente'` en `src/data/tiendasCadenas.js`.

`register-ametller-stores-sync.ps1` registra la tarea de Windows con los ajustes
de la tarea de Sorli. No sobrescribe una tarea existente. Para comprobar una
compilación separada, usar el mismo directorio en ambos sitios:

```powershell
$env:QF_OUT_DIR = 'dist-ametller'
node node_modules/astro/astro.js build --outDir dist-ametller
node scripts/check-ametller-tiendas.mjs
node scripts/check-seo.mjs
```

Para validar solo esta sección sin cargar el resto de categorías y productos:

```powershell
node scripts/build-ametller-tiendas.mjs
$env:QF_OUT_DIR = 'dist-ametller'
node scripts/check-ametller-tiendas.mjs
```

Esta compilación copia las plantillas reales a `outputs/ametller-validation/`,
limita únicamente sus rutas estáticas a Ametller y consulta las tablas públicas.
Mantiene las otras cadenas en memoria para comprobar los enlaces de cercanía.
El directorio generado es una validación local, no un paquete de publicación
de toda la web. `check-seo.mjs` requiere la compilación completa.

## Validación inicial (28-11-2026)

- 152 tiendas cargadas, 6.536 fechas desde el 23-11-2026 hasta el 06-01-2027.
- Todos los teléfonos a `null`. Dos aparcamientos y una tienda de Andorra fuera.
- 9 pruebas de transformación y el check de calendario semanal correctos.
- Compilación específica: 222 páginas Ametller y el índice de supermercados;
  220 páginas Ametller indexables, 2 municipales con `noindex` según la regla
  compartida. Mapas, calendarios, ausencia de teléfono y sitemap verificados.
- La tarea de Windows se ejecutó correctamente (`LastTaskResult=0`) y la carga
  se verificó después de repetirla. Próxima ejecución: lunes 30-11 a las 07:40.
- Revisión en Chromium de escritorio (1440 px) y móvil (390 px): mapa visible,
  calendario de 7 días, sin teléfonos, errores JavaScript ni desbordamiento
  horizontal. Capturas en `outputs/ametller-*.png`.
- La compilación general se interrumpió al permanecer en la carga de categorías,
  sin llegar a las rutas de tiendas. No se ha publicado ni desplegado la web.
