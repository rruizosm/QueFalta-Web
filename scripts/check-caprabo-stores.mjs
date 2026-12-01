import assert from 'node:assert/strict';
import { parseListing, isCaprabo, buildDirectory, assertDirectory, cityName, isHoliday } from './lib/caprabo-stores.mjs';
import { esEspecial, textoDia, fraseDia } from '../src/lib/tiendasFormato.js';

const sample = { ceco: '123', tipo: 'SUPERMERCADO', nombre_web: 'CAPRABO TEST', cp: '08001',
  direccion: 'C/ Test, 1', municipio: 'Barcelona', provincia: 'Barcelona', latitud: '41,38', longitud: '2,17',
  telefono: '932616060', turno_digital: '0' };
for (const day of ['l', 'm', 'x', 'j', 'v', 's', 'd']) Object.assign(sample, {
  [`hora_${day}_ap_1`]: '09:00', [`hora_${day}_ci_1`]: '21:00',
  [`hora_${day}_ap_2`]: '', [`hora_${day}_ci_2`]: '',
});
const options = { today: '2026-11-28', syncedAt: '2026-11-28T12:00:00Z', days: 42 };
assert.deepEqual(parseListing(`var json = ${JSON.stringify([sample])}; alert('never run');`), [sample]);
assert.throws(() => parseListing('var json = [process.exit()];'));
assert.throws(() => parseListing('var anything = [];'));
const excluded = [
  { ...sample, nombre_web: 'RAPID TEST' }, { ...sample, nombre_web: 'ALIPROX TEST' },
  { ...sample, tipo: 'GASOLINERA' }, { ...sample, cp: 'AD500' }, { ...sample, nombre_web: 'CAPRABOX' },
];
assert(excluded.every((r) => !isCaprabo(r)));
const directory = buildDirectory([sample, ...excluded], options);
assert.equal(directory.stores.length, 1);
assert.equal(directory.excluded, 5);
assert.equal(directory.stores[0].phone, null);
assert(!JSON.stringify(directory).includes('932616060'));
assert.equal(directory.stores[0].latitude, 41.38);
assert.equal(directory.stores[0].has_parking, null);
assert.equal(directory.hours[0].date, '2026-11-23');
assert(directory.hours.every((h) => h.status === 'open' && h.special_code === 'WEEKLY'));
for (const date of ['2026-12-06', '2026-12-08', '2026-12-25', '2026-12-26', '2027-01-01', '2027-01-06']) {
  assert(!directory.hours.some((h) => h.date === date), date);
}
assert(isHoliday('2026-12-07', '22550'));
assert(!isHoliday('2026-12-07', '08001'));
assert(isHoliday('2027-08-16', '22550'));
assert(isHoliday('2027-06-24', '08001'));
assert(isHoliday('2028-02-03', '08001'), 'Unknown calendar year must not generate unverified hours');
const blankSunday = { ...sample, hora_d_ap_1: '', hora_d_ci_1: '' };
assert(!buildDirectory([blankSunday], options).hours.some((h) => new Date(`${h.date}T12:00Z`).getUTCDay() === 0));
const split = { ...sample, hora_l_ci_1: '14:00', hora_l_ap_2: '16:30', hora_l_ci_2: '21:00' };
assert.equal(buildDirectory([split], options).hours.find((h) => h.date === '2026-11-23').opens_2, '16:30');
assert.throws(() => buildDirectory([{ ...split, hora_l_ap_2: '13:30' }], options));
assert.throws(() => buildDirectory([{ ...sample, hora_m_ci_1: '' }], options));
assert.throws(() => buildDirectory([sample, sample], options));
assert.throws(() => buildDirectory([{ ...sample, latitud: '' }], options));
assertDirectory(directory, { minStores: 1 });
assert.throws(() => assertDirectory(directory, { minStores: 2 }));
assert.throws(() => assertDirectory(directory, { minStores: 1, previousCount: 2 }));
assert.throws(() => assertDirectory({ ...directory, hours: [] }, { minStores: 1 }));
assert.equal(cityName('Santa Maria De Palautorde'), 'Santa Maria de Palautordera');
assert.equal(cityName('L´Hospitalet De Llobregat'), "L'Hospitalet de Llobregat");
const wrongProvince = buildDirectory([{ ...sample, cp: '17178', municipio: 'Les Preses' }], options);
assert.equal(wrongProvince.stores[0].province, 'Girona');
assert.equal(wrongProvince.issues.length, 1);
const weekly = ['2026-11-28', 'o', '09:00', '21:00', 'WEEKLY', null, null];
assert(!esEspecial(weekly));
assert.match(textoDia(weekly), /horario habitual/);
assert.match(fraseDia(weekly), /según su horario habitual/);
assert(esEspecial(['2026-12-08', 'c', null, null, 'C']));
console.log('Caprabo: filtros, ausencia de teléfonos, ubicaciones, horarios partidos, festivos y guardarraíles OK');
