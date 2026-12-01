# Directorio de tiendas Condis

Implementado y cargado en Supabase el 28-11-2026. Reutiliza las plantillas y el
diseño de Mercadona: cadena → provincia → municipio → ficha, desde
`/supermercados/condis/tiendas/`. Sin cambios de esquema ni despliegue web.

## Fuente e inventario

- Localizador: https://www.condis.es/nuestras-tiendas/
- El HTML declara `data-stores-finder` y `data-config`. Se descubre desde ahí el
  JSON `/wp-content/uploads/condis/stores-finder-es.json` y su versión; no se fija
  el hash del fichero ni se ejecuta código remoto.
- El módulo oficial `storesFinder-C3UZwZg4.js` confirmó el orden de los 13 campos,
  los indicadores binarios de servicios/secciones y los horarios de lunes a domingo.
- 779 registros originales. Carga inicial: **748 tiendas**, en 183 municipios:
  Barcelona 652, Girona 61, Tarragona 18, Lleida 9 e Islas Baleares 8.
- Se excluyen 16 registros de Andorra y 3 Condisline que no están verificados como
  tiendas abiertas al público. La web muestra el alcance y advierte que el recuento
  no corresponde al total de la red.
- 12 registros de cinco direcciones repetidas quedan excluidos, sin elegir
  arbitrariamente coordenadas, teléfonos ni horarios: C/ Molí, 25 y C/ Pou, 25
  (Barcelona); C/ Marina, 106 y C/ Marina, 21 (Montgat); C/ d'Artrutx, 24 (Maó).
  Las variaciones de acentos/mayúsculas también se consideran duplicadas.
  El informe JSON del dry run conserva las filas para conciliarlas.

## Identidad y datos

El JSON no expone un ID persistente. `external_id` es `addr_` más los primeros 24
caracteres hexadecimales de SHA-256 de CP y dirección normalizada. No depende del
orden de filas, enseña, teléfono, municipio ni coordenadas. Una corrección de calle
o CP requiere conciliación: no se aplica asociación difusa automática. El sync
aborta si desaparece más del 2 % de IDs previos, aunque el total no disminuya.

Se normalizan municipios como Bellaterra → Cerdanyola, Valldoreix → Sant Cugat,
Segur de Calafell → Calafell y La Pineda → Vila-seca. Se conservan nombre oficial,
enseña, dirección, coordenadas, secciones y servicios. Nuevas enseñas, etiquetas o
bits no reconocidos abortan la carga para revisar el cambio de formato.

Los números repetidos `900167167` y `935653400` no se publican como teléfonos
locales sin verificar su naturaleza. Se conserva el dato original en
`hours_text.phone` para revisión; 544 tiendas tienen teléfono público en esta
carga. 80 anuncian parking gratuito. Comida preparada, fecha de apertura y estado
temporal quedan desconocidos (`null`), sin deducirlos de las horas o la enseña.

## Horarios

Horario habitual semanal, sin calendario de excepciones publicado. Un texto único
se aplica a los siete días, como hace el localizador; un array representa lunes a
domingo. Se admiten dos tramos, cierres explícitos, medianoche y cruces de día.
Se conserva el original en `hours_text.weekly`.

Se proyectan 42 días, incluyendo desde el lunes de la semana actual, con código
`WEEKLY`. La carga contiene **30.656 filas**, del 23-11-2026 al 08-01-2027.
Los festivos conocidos se omiten: ausencia de fila significa desconocido, nunca
cierre confirmado. Calendarios 2026/2027 de Cataluña reutilizados de Caprabo;
Baleares contrastado con las páginas oficiales:

- https://www.caib.es/sites/calendarilaboral/es/aao_2026/
- https://www.caib.es/sites/calendarilaboral/es/aao_2027/

Se omiten conservadoramente los festivos en domingo, el 26 de diciembre y el 17
de enero en Menorca. Fuera de los años/provincias soportados no se generan horas.
Los festivos locales y vísperas no están confirmados y así se advierte en la web.
No se publica `OpeningHoursSpecification` con fechas inferidas.

Dos textos ambiguos se conservan, se notifican y dejan el día sin horario:
`09:00 - 14:00 - 21:00` y `09:00 - 2100`. No se corrigen por suposición.

## Actualización

Desde la raíz de `quefalta-web`, usando las variables existentes del backend:

```powershell
$env:DRY_RUN='1'
$env:OUTPUT_FILE='outputs/condis-directory.json'
node --env-file=../MercaAppMobile/.env.local scripts/sync-condis-stores.mjs
Remove-Item Env:DRY_RUN
node --env-file=../MercaAppMobile/.env.local scripts/sync-condis-stores.mjs
```

Requiere `SUPABASE_URL` o `EXPO_PUBLIC_SUPABASE_URL` y
`SUPABASE_SERVICE_ROLE` para escribir. Sin secretos en el código ni en la web.
`DRY_RUN=1` no escribe en la base de datos; `OUTPUT_FILE` guarda el informe local.
Opciones: `MIN_STORES=740`, `HORIZON_DAYS=42` (7–60).

Las escrituras se limitan a `chain=condis`. Se cargan tiendas y horarios antes
de retirar registros ausentes y fechas obsoletas. Hay comprobación posterior
de IDs, fecha de fuente y recuento de horarios. No es una transacción global:
si se interrumpe, hay que repetir la ejecución para terminarla.
Aborta ante pérdida superior al 2 %, cobertura horaria menor del 90 %, más de
20 registros duplicados o demasiados días semanales ilegibles.

Conviene ejecutar diariamente y recompilar el sitio para refrescar textos y
recuentos estáticos. La ficha ya recupera el calendario desde la API pública.
No se ha creado una programación automática ni se ha publicado la web.

## Verificación

```powershell
node scripts/check-condis-stores.mjs --snapshot
node scripts/check-tiendas-semana.mjs
node scripts/check-caprabo-stores.mjs
node scripts/check-condis-pages.mjs
node scripts/check-condis-browser.mjs
```

Importador, identidad, filtros, fechas, horarios partidos/ambiguos y cierres
habituales verificados. Supabase confirma 748 tiendas y 30.656 horarios.
Las 937 páginas reales se han renderizado: 748 fichas, 183 municipios,
5 provincias y directorio. Se comprueban canonical, enlaces internos, JSON-LD,
alcance, ausencia de teléfonos compartidos y distinción de horarios habituales.

Chromium: cuatro niveles a 1440 y 390 px, sin errores JavaScript ni
desbordamiento horizontal. Capturas en `outputs/condis-review/`; revisadas
visualmente la portada de escritorio y una ficha móvil. El mapa externo no
terminó de pintar en la captura; los enlaces se generan con las coordenadas de
la fuente. No se ha ejecutado el build completo del catálogo ni un despliegue.
