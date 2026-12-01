# Directorio de Eroski

Implementación del 28-11-2026. Usa las mismas plantillas y estilos del directorio
de Mercadona: cadena, provincia, municipio y tienda.

Actualización: por petición del usuario se retiran los teléfonos de la web para
todas las cadenas, incluida Caprabo: ficha, FAQ, títulos, descripciones y JSON-LD.
El cargador web ya no consulta el campo `phone`; los datos de origen permanecen
en la base de datos. Validado renderizando 44 páginas de los cuatro niveles de
las 11 cadenas con datos. Condis, aún sin tiendas cargadas, se aisló únicamente
en la comprobación; la eliminación en las plantillas comunes también le aplica.

## Fuente y cobertura

- Fuente: https://www.eroski.es/tiendas/buscador-de-tiendas/ y sus páginas provinciales.
- Cada página provincial contiene un atributo `data-stores` con identificador,
  dirección, código postal, municipio, coordenadas, teléfono, horario semanal y
  fechas de cierre (`dias_cerrado`). No hace falta consultar el AJAX del mapa.
- Se contrasta el listado completo con todos los `wpsl_stores-sitemap*.xml`
  anunciados por el índice oficial. La lectura inicial reunió exactamente las
  1.150 URLs del sitemap en 44 páginas provinciales.
- Se incluyen 1.101 establecimientos de alimentación de España: Eroski City 666,
  Center 182, hipermercados 36, otro supermercado Eroski 1, Familia 80, Aliprox 70,
  Rapid 42, Aprop 22, Onda 1 y Economato 1. La web explica que cuenta la red y sus
  enseñas asociadas. Caprabo mantiene su sección separada.
- Se excluyen 39 gasolineras, 5 agencias de viajes y 5 supermercados de Gibraltar.
  El país publicado por una ficha de Gibraltar es incorrecto; se filtra también
  por su ruta, no solo por el campo país.
- No se inventan aparcamiento, servicios, comida preparada, estado de apertura ni
  fecha de inauguración. La fuente actual no los aporta: se guardan como NULL.

## Horarios

Se generan fechas desde seis días antes de la lectura hasta 34 días después, para
mantener toda la semana en pantalla. Un cierre por fecha prevalece sobre la semana.
Se admiten dos tramos diarios y horarios que cruzan medianoche.

El listado de cierres no prueba aperturas excepcionales. Se mantiene la semana
publicada en domingos y días corrientes, pero no se infiere una apertura extra
porque falte un cierre. Los festivos nacionales habituales y el 26 de diciembre
en Baleares/Cataluña quedan sin fila si no tienen cierre explícito. Otros festivos
locales/autonómicos y las vísperas pueden alterar el horario: la ficha lo explica.
No hay excepciones libres (`horario_exc`) en las 1.150 entradas de la lectura
inicial; si aparecen en el futuro, el sincronizador aborta hasta interpretarlas.

## Ejecución

El sincronizador vive en este repositorio, junto a la integración web:

```powershell
$env:DRY_RUN='1'
$env:OUTPUT_FILE='outputs/eroski/directory-preview.json'
node --env-file=../MercaAppMobile/.env.local scripts/sync-eroski-stores.mjs
```

Para importar, quitar `DRY_RUN` del entorno y ejecutar el mismo comando. Requiere
`SUPABASE_URL` o `EXPO_PUBLIC_SUPABASE_URL`, y `SUPABASE_SERVICE_ROLE`. El wrapper
`scripts/run-eroski-stores-sync.ps1` usa el fichero de entorno de MercaAppMobile y
guarda logs en `outputs/eroski/logs/`. Las credenciales no se guardan en el código.

La escritura se limita a `chain='eroski'` en `stores` y `store_hours`, sin migración
de esquema. Hay guardas de volumen (mínimo 1.050 y 98 % del directorio anterior),
cobertura de sitemap, unicidad, coordenadas, códigos postales, formatos y horarios.
Solo después de completar los upserts se retiran registros anteriores. La carga
no es transaccional; un fallo parcial se recupera repitiendo el sync idempotente.

La tarea semanal sigue la frecuencia del resto de directorios (lunes a las 07:40).
Actualizar las tablas no publica la web: se necesita una nueva compilación y el
despliegue habitual. El HTML de «hoy» sigue requiriendo recompilación diaria.

## Comprobaciones

```powershell
node --test scripts/lib/eroski-stores.test.mjs
npm run build
node --max-old-space-size=8192 scripts/check-seo.mjs
node scripts/check-eroski-tiendas.mjs
```

Las pruebas cubren HTML escapado, horarios partidos, cierres por fecha, festivos
sin apertura confirmada, exclusiones geográficas, datos inválidos y listas parciales.
El control SEO general conserva los HTML del sitemap en memoria; con el tamaño
actual de la web necesita ampliar el límite de Node (el límite predeterminado se
agotó en la comprobación del 28-11-2026).

Importación inicial verificada en Supabase: 1.101 tiendas en 43 provincias y 567
nombres de localidad de origen (561 al agrupar variantes de acentos y mayúsculas),
con 44.037 registros de horario (22-11-2026 a 01-01-2027). Todas las
tiendas tienen horario futuro. Tarea de Windows registrada y probada con resultado
0; próxima ejecución: 30-11-2026 a las 07:40, hora local.

Compilación completa correcta: 73.629 páginas. Comprobación específica de Eroski:
1.706 páginas, 1.101 fichas contrastadas con la importación y 5.870 enlaces de
tiendas válidos. Siete pruebas del importador correctas. Lectura pública `anon`
verificada para las 1.101 tiendas y las 44.037 filas de horario. Revisión en
Chromium a 1.440 y 390 píxeles: portada, provincia, municipio y ficha en escritorio;
portada y ficha en móvil, sin desbordamientos ni errores de JavaScript. Capturas
y logs locales en `outputs/eroski/`. Sin commit ni despliegue.

Control SEO general correcto con 8 GB de heap: 49.518 URLs del sitemap en 20
ficheros; canonicals, hreflang, FAQ visible, enlaces y asociación de apps correctos.
