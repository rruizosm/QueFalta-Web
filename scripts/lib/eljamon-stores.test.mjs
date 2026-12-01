import test from 'node:test';
import assert from 'node:assert/strict';
import { identity, parseResponse, parseRange, parseWeek, isHoliday, buildDirectory } from './eljamon-stores.mjs';

const options = { today: '2026-11-30', syncedAt: '2026-11-30T10:00:00Z', days: 42 };
const row = (address = 'Calle Mayor 1', original = 'De Lunes a Sábado: 09:00 a 14:30 y de 17:30 a 21:30') => ({
  name: 'Supermercados El Jamón', address, city: 'Lepe', province: 'Huelva', cp: '21440',
  latitude: 37.254, longitude: -7.204, original, id: identity('21440', address),
});
test('parse public map JSON, including empty hours, without executing returned JS', () => {
  const info = '<h3>Supermercados <br/> El Jamón</h3><p>Calle Mayor 1<br/>Lepe, Huelva Spain 21440</p><b>Horario:</b> <br/><div class="wpsl-distance">1 km</div>';
  const html = `var locations = ${JSON.stringify({ locations: [{ lat: '37.254', lng: '-7.204', infowindow: info }] })};\nthrow new Error('never execute');`;
  const [shop] = parseResponse(html);
  assert.equal(shop.original, ''); assert.equal(shop.cp, '21440'); assert.equal(shop.name, 'Supermercados El Jamón');
  assert.throws(() => parseResponse('var locations = alert(1);'));
  assert.throws(() => parseResponse(html.replace('37.254', '0')));
});
test('identity survives order, case, accents and coordinate/phone changes', () => {
  assert.equal(identity('21440', ' Calle Andalucía  1 '), identity('21440', 'calle andalucia 1'));
  assert.notEqual(identity('21440', 'Calle Mayor 1'), identity('21441', 'Calle Mayor 1'));
});
test('split and continuous hours, afternoon closure and explicit Sunday closure', () => {
  const { week, issues } = parseWeek('De Lunes a Viernes: 09:00 a 14:30 y de 17:30 a 21:30 Sábado: 09:00 a 15:00, tarde cerrado. Domingo: Cerrado');
  assert.deepEqual(issues, []); assert.equal(Object.keys(week).length, 7);
  assert.equal(week[1].opens_2, '17:30'); assert.equal(week[6].closes, '15:00'); assert.equal(week[6].opens_2, null); assert.equal(week[7].status, 'closed');
});
test('omitted Sunday, absent and ambiguous hours remain unknown', () => {
  assert.equal(parseWeek('De Lunes a Sábado: 09:00 a 22:00').week[7], undefined);
  assert.deepEqual(parseWeek('').week, {});
  assert.deepEqual(parseWeek('09:00 a 22:00').week, {});
  assert.equal(parseWeek('Lunes: consultar tienda Martes: 09:00 a 21:30').week[1], undefined);
  assert.equal(parseWeek('Lunes: consultar tienda Martes: 09:00 a 21:30').week[2].opens, '09:00');
});
test('invalid/overlapping times and unrecognised qualifiers cannot become hours', () => {
  for (const s of ['25:00 a 26:00', '22:00 a 09:00', '09:00 a 15:00 y de 14:30 a 21:00', '09:00 a 22:00 excepto festivos', '09:00 a 22:00 desde julio']) assert.equal(parseRange(s), null, s);
  assert.throws(() => parseWeek('Lunes: 09:00 a 22:00 Lunes: Cerrado'));
});
test('Andalusian holidays, original Sundays and unknown years are not asserted open', () => {
  for (const d of ['2026-12-06','2026-12-07','2026-12-08','2026-12-25','2027-01-01','2027-02-28','2027-03-01','2028-01-03']) assert(isHoliday(d), d);
  assert(!isHoliday('2026-11-30'));
});
test('full map uses explicit brand exclusions instead of incomplete El Jamón category', () => {
  const maxico = row('Maxico 1'), cash = { ...row('Cash 1'), name: 'Cash Lepe' };
  const d = buildDirectory([row(), maxico, cash, row('Closed 1', 'Cerrado definitivamente')], [maxico], options);
  assert.equal(d.stores.length, 1); assert.deepEqual(d.excluded.map((s) => s.reason), ['maxico', 'cash_lepe', 'permanent_closure']);
  assert(d.hours.every((h) => h.chain === 'eljamon' && h.date >= options.today));
  assert(!d.hours.some((h) => ['2026-12-06','2026-12-07','2026-12-08'].includes(h.date)));
  assert(d.hours.every((h) => h.special_code === 'WEEKLY'));
  assert.equal(d.stores[0].phone, null); assert.equal(d.stores[0].has_parking, null);
});
test('seasonal closure is retained and missing hours never invent a calendar', () => {
  const d = buildDirectory([row('Seasonal 1', 'Cerrado por fin de temporada'), row('Unknown 1', '')], [], options);
  assert.equal(d.stores[0].status, 'temp_closed');
  assert.equal(d.hours.length, 42); assert(d.hours.every((h) => h.status === 'closed' && h.special_code === 'TEMPORARY_CLOSING' && h.opens === null));
  assert.equal(d.stores[1].hours_text.missing, true); assert.equal(d.issues.filter((s) => s.reason === 'missing_or_ambiguous_hours').length, 1);
});
test('source identity loss, duplicate address and conflicting category block publication', () => {
  assert.throws(() => buildDirectory([row()], [], { ...options, previous: [{ external_id: 'old_address', published: true }] }), /reconciliar/);
  assert.throws(() => buildDirectory([row(),row()], [], options), /repetida/);
  assert.throws(() => buildDirectory([row()], [row('Other 1')], options), /categorías/);
  assert.throws(() => buildDirectory([{ ...row(), province: 'Sevilla' }], [], options), /provincia/);
});
test('a closure notice takes precedence over an obsolete weekly schedule', () => {
  const original = 'De Lunes a Sábado: 09:00 a 22:00 Cerrado por fin de temporada Cerrado definitivamente';
  assert.deepEqual(parseWeek(original).week, {});
  const d = buildDirectory([row('Closed', original)], [], options);
  assert.equal(d.stores.length, 0); assert.equal(d.hours.length, 0); assert.equal(d.excluded[0].reason, 'permanent_closure');
});
