# Tiendas Aldi

`sync-aldi-stores.mjs` consulta el listado `/api/store/uberall/all` y las
fichas `/api/store/uberall/<id>/es` del localizador oficial de Aldi. Las fichas
aportan servicios y más excepciones de horario que el listado resumido.
Escribe exclusivamente `chain='aldi'` en `stores` y `store_hours`, sin migración.

```powershell
./scripts/run-aldi-stores-sync.ps1 -DryRun
./scripts/run-aldi-stores-sync.ps1
node --test scripts/lib/aldi-stores.test.mjs
node scripts/check-tiendas-semana.mjs
node scripts/build-aldi-tiendas.mjs
node scripts/check-aldi-tiendas.mjs
```

El lanzador usa `.env.local` de esta web o, si falta, el de
`../MercaAppMobile/`. Variables: `SUPABASE_URL` o `EXPO_PUBLIC_SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE`. Las claves no se imprimen y los logs se guardan en
`scripts/logs/`. Variables opcionales: `MIN_STORES=500`, `HORIZON_DAYS=42`
(14–60), `DRY_RUN=1`, `OUTPUT_FILE` (solo datos normalizados). `INPUT_FILE`
permite pruebas con una captura de las fichas oficiales, únicamente en dry run.

## Datos y reglas

- Identificador: ID numérico de Uberall, estable e independiente de la dirección.
  El identificador comercial `ES…` se conserva en `hours_text.identifier`.
- Solo establecimientos de España. Provincia por CP, coordenadas oficiales
  comprobadas para Península/Baleares y Canarias. Sin geocodificación inventada.
- No se almacenan contactos: `phone=null`. No se deducen fecha de apertura,
  cierre temporal ni comida preparada a partir de textos comerciales o de que
  falte un horario. Los servicios no anunciados quedan desconocidos.
- Una ubicación sin horas permanece publicada con calendario desconocido.
  El directorio dice explícitamente que aparecer en el localizador no confirma
  que el establecimiento esté abierto.
- Calendario de 42 días desde el lunes, con excepciones oficiales hasta 180 días.
  La excepción por fecha prevalece sobre la semana. La semana se marca `WEEKLY`;
  los días omitidos (también domingos) quedan sin fila, nunca cerrados por defecto.
- No se proyecta el horario semanal sobre festivos nacionales ni ciertas fechas
  señaladas (Semana Santa 2026/2027, 7 diciembre 2026, 26 diciembre en Baleares y
  Cataluña). Este filtro no es un calendario autonómico/local completo: la web
  explica que esos festivos pueden alterar el horario habitual. Una excepción
  oficial explícita siempre prevalece sobre el filtro.
- El día anunciado abierto sin horas se conserva abierto con horas nulas.
- Se detiene antes de escribir si falla una ficha tras los reintentos, aparecen
  servicios nuevos, IDs/direcciones repetidos, coordenadas/horarios inválidos,
  menos de 500 tiendas o del 98 % del recuento anterior, o más del 2 % sin calendario.
- Las altas/actualizaciones se escriben por lotes. Solo después se eliminan las
  fechas sustituidas de la semana actual y futuras, se conservan 60 días de
  histórico y se despublican bajas. La escritura no es transaccional: ante un
  fallo intermedio, repetir la ejecución antes de regenerar la web.

## Web y mantenimiento

La configuración de Aldi en `src/data/tiendasCadenas.js` activa las plantillas
compartidas: directorio, provincia, municipio, ficha, mapas, cercanía, precios de
referencia, FAQ y SEO. Los precios básicos corresponden al catálogo peninsular,
no se atribuyen a una tienda física de Canarias o Baleares.

Conviene sincronizar antes de cada build y al menos semanalmente. Este cambio
incluye el lanzador manual; no registra una nueva tarea programada ni despliega
la web. Los calendarios de las fichas consultan los datos públicos de Supabase;
los textos, recuentos y resúmenes estáticos requieren regenerar y publicar.

La compilación específica usa las plantillas reales y datos públicos actuales,
conserva otras cadenas para los cruces y genera `dist-aldi/`. Es validación local
de la sección, no un paquete de despliegue del sitio completo.

## Validación inicial — 30 noviembre 2026

- Lectura completa de las 523 fichas; sin IDs ni direcciones/CP repetidos.
- Carga verificada en Supabase: 523 tiendas y 23.867 filas de horarios. Hay
  calendario en 516 establecimientos y siete sin datos; 451 anuncian aparcamiento.
  Las excepciones explícitas conservadas llegan al 17 mayo 2027.
- Los siete casos sin horario son Torrevieja (CV 905), Villa de Otura, Madrid
  (Galileo), Málaga (Juan Sebastián Elcano), Palma (Camí de Genova), Zaragoza
  (Tiziano) y Adeje (El Horno). No se han inferido cierres ni próximas aperturas.
- Ocho pruebas Aldi, nueve del parser compartido de Ametller y el check del
  calendario semanal correctos.
- Compilación específica: 920 páginas Aldi (523 fichas, 348 municipios,
  48 provincias y directorio), más el índice general de supermercados.
  Enlaces internos Aldi, canonical, sitemap, mapas y datos estructurados validados.
- Diez revisiones en Edge: directorio, provincia, municipio y dos fichas (con/sin
  horario), a 1440 y 390 px. Sin errores JS ni desbordamiento horizontal.
  Capturas en `outputs/aldi-*.png`.
- Sin despliegue, commit ni alta de tarea programada.
