// Lectura del localizador oficial de Hiperber (hiperber.com/supermercados-hiperber/,
// plugin Agile Store Locator de WordPress). Funciones puras, sin red. Formato y
// reglas: docs/HIPERBER-TIENDAS.md.
//
// Hiperber no publica horarios (todas las fichas traen open_hours a "0"), ni
// teléfono ni página por tienda: solo se guarda el directorio (`stores`), sin
// filas en `store_hours`.

export const CHAIN = 'hiperber';
export const SOURCE = 'https://hiperber.com/supermercados-hiperber/';
// Misma petición que hace el mapa de la página; no necesita el nonce.
export const STORES_URL = 'https://hiperber.com/wp-admin/admin-ajax.php?action=asl_load_stores&load_all=1&layout=1';

const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const slug = (value) => clean(value).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Localidad publicada (slug) → [municipio, núcleo]. Hiperber escribe algunos
// municipios sin tilde o en castellano antiguo, y algunas pedanías de Elche como
// si fueran municipio. Los nombres dobles («Elche/Elx») cruzan con las otras
// cadenas por cualquiera de sus partes (src/lib/tiendas.js).
const CITIES = new Map([
  ['alcoy', ['Alcoy/Alcoi']],
  ['alfaz-del-pi', ["L'Alfàs del Pi"]],
  ['alicante', ['Alicante/Alacant']],
  ['almoradi', ['Almoradí']],
  ['benejuzar', ['Benejúzar']],
  ['callosa-de-ensarria', ["Callosa d'en Sarrià"]],
  ['crevillente', ['Crevillent']],
  ['elche', ['Elche/Elx']],
  ['hondon-de-las-nieves', ['Hondón de las Nieves']],
  ['jijona', ['Jijona/Xixona']],
  ['la-hoya-elche', ['Elche/Elx', 'La Hoya']],
  ['las-bayas', ['Elche/Elx', 'Las Bayas']],
  ['monovar', ['Monóvar/Monòver']],
  ['pinoso', ['El Pinós/Pinoso']],
  ['redovan', ['Redován']],
  ['san-juan', ["Sant Joan d'Alacant"]],
  ['torrellano-elche', ['Elche/Elx', 'Torrellano']],
]);

// Localidades revisadas el 05-12-2026 que ya se escriben bien con titleCase.
const REVIEWED = new Set(`albatera altea aspe benidorm biar bigastro callosa-de-segura catral cox dolores el-campello
ibi jacarilla la-romana monforte-del-cid muro-de-alcoy mutxamel novelda onil petrer pilar-de-la-horadada rafal
san-isidro san-vicente-del-raspeig santa-pola sax torrevieja villena`.split(/\s+/));

const SMALL = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'en']);

/** «PILAR DE LA HORADADA» o «Pilar De La Horadada» → «Pilar de la Horadada». */
export function titleCase(value) {
  return clean(value).toLocaleLowerCase('es').split(' ').map((word, i) => (i > 0 && SMALL.has(word)
    ? word
    : word.replace(/(^|[(\-/'’])(\p{L})/gu, (_, sep, c) => sep + c.toLocaleUpperCase('es')))).join(' ');
}

/** Localidad publicada → { city, locality, known }. `locality`: pedanía, si la hay. */
export function normalizeCity(raw) {
  const known = CITIES.get(slug(raw));
  if (known) return { city: known[0], locality: known[1] ?? null, known: true };
  return { city: titleCase(raw), locality: null, known: REVIEWED.has(slug(raw)) };
}

/** «Hiperber Logística Y Distribución - Altabix  II» → «Altabix II». */
const NAME_FIXES = new Map([['Alamoradi II', 'Almoradí II']]);
export function branchName(title) {
  const tail = clean(String(title ?? '').split(/\s-\s/).slice(1).join(' - ')) || clean(title);
  const name = tail.replace(/\b(i{1,3}|iv|v|vi{1,3})\b/gi, (n) => n.toUpperCase());
  return NAME_FIXES.get(name) ?? name;
}

/** Dirección publicada, sin barras invertidas ni espacios dobles. */
export const cleanAddress = (value) => clean(String(value ?? '').replace(/\\/g, '/')).replace(/^C\/\s*/i, 'C/ ');

// Ubicaciones mal publicadas, geolocalizadas por dirección en CartoCiudad (IGN)
// el 05-12-2026. id → [dirección publicada, coordenadas publicadas, latitud, longitud].
// Solo se aplican mientras Hiperber mantenga esa dirección y esas coordenadas.
const LOCATION_FIXES = new Map([
  // Dolores: el mapa la sitúa en Elche (calle Doctor Marañón, 20).
  ['154', ['Dtor. Marañon 20 Y Elche 4-1', '38.2709449,-0.6875977', 38.139832, -0.769381]],
]);

/** Solo coordenadas dentro de la Comunidad Valenciana y alrededores. */
function coordinates(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude > 37.5 && latitude < 40.9 && longitude > -1.8 && longitude < 0.6
    ? { latitude, longitude } : null;
}

export function locate(row) {
  const published = `${clean(row.lat)},${clean(row.lng)}`;
  const fix = LOCATION_FIXES.get(clean(row.id));
  if (fix && fix[0] === clean(row.street) && fix[1] === published) return { latitude: fix[2], longitude: fix[3], fixed: true };
  const location = coordinates(row.lat, row.lng);
  return location ? { ...location, fixed: false } : null;
}

/** Ficha del localizador → { store, fixed, known } o { reason } si no se puede cargar. */
export function normalizeStore(row, { today, syncedAt }) {
  const externalId = clean(row.id);
  const street = cleanAddress(row.street);
  const postalCode = clean(row.postal_code);
  const { city, locality, known } = normalizeCity(row.city);
  if (!/^\d+$/.test(externalId) || !street || !city || !/^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(postalCode)) return { reason: 'datos' };
  const location = locate(row);
  return {
    fixed: location?.fixed ?? false,
    known,
    store: {
      chain: CHAIN,
      external_id: externalId,
      country: 'ES',
      name: branchName(row.title),
      format: null,
      address: locality ? `${street} (${locality})` : street,
      address_extra: null,
      postal_code: postalCode,
      city,
      province: titleCase(row.state) || 'Alicante',
      latitude: location?.latitude ?? null,
      longitude: location?.longitude ?? null,
      phone: null,
      has_parking: null,
      has_ready_meals: null,
      opened_on: null,
      services: null,
      status: null,
      status_from: null,
      status_to: null,
      hours_text: null,
      store_url: null,
      published: true,
      retired_at: null,
      source_url: SOURCE,
      source_date: today,
      synced_at: syncedAt,
    },
  };
}

/** ¿Trae algún día con horario? Hoy todas las fichas traen "0" en cada día. */
export function publishesHours(value) {
  try {
    const days = typeof value === 'string' ? JSON.parse(value) : value;
    return !!days && Object.values(days).some((v) => clean(v) && clean(v) !== '0');
  } catch {
    return false;
  }
}

/** `rows`: respuesta del localizador (lista de fichas). */
export function buildDirectory(rows, { today, syncedAt }) {
  const stores = [];
  const issues = [];
  const corrected = [];
  const unlocated = [];
  const unknownCities = [];
  const withHours = [];
  let rejected = 0;
  const seen = new Set();
  for (const row of rows) {
    const label = `${clean(row.id)} ${clean(row.city)}`;
    const { store, fixed, known } = normalizeStore(row, { today, syncedAt });
    if (!store || seen.has(store.external_id)) {
      rejected += 1;
      issues.push(`${label} rechazada: ${clean(row.postal_code)} ${clean(row.street)}`);
      continue;
    }
    seen.add(store.external_id);
    stores.push(store);
    if (fixed) corrected.push(label);
    if (store.latitude === null) unlocated.push(label);
    if (!known) unknownCities.push(`${label} → ${store.city}`);
    // Si algún día publica horarios, avisar: hoy se ignoran.
    if (publishesHours(row.open_hours)) withHours.push(label);
  }
  return { total: rows.length, stores, issues, corrected, unlocated, unknownCities, withHours, rejected };
}

// Evita que una lectura incompleta o un cambio de formato pisen el directorio.
export function assertDirectory(directory, { minStores = 65, previousCount = 0 } = {}) {
  const { total, stores, unlocated, rejected } = directory;
  if (stores.length < minStores) throw new Error(`solo ${stores.length} tiendas (minimo ${minStores})`);
  if (rejected > Math.max(1, total * 0.02)) throw new Error(`${rejected} tiendas rechazadas`);
  if (unlocated.length > Math.max(1, total * 0.03)) throw new Error(`${unlocated.length} tiendas sin coordenadas`);
  const required = Math.ceil(previousCount * 0.95);
  if (stores.length < required) throw new Error(`${stores.length} tiendas frente a ${previousCount} publicadas (minimo ${required})`);
}
