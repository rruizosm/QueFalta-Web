// Extract the published BOE table after verifying all column headers. This is a
// reviewed local calendar, not a dependency on BOE availability during syncs.
import { mkdir, writeFile } from 'node:fs/promises';
const columns = { Andalucia: 'ES-AN', Aragon: 'ES-AR', Asturias: 'ES-AS', Baleares: 'ES-IB', Canarias: 'ES-CN', Cantabria: 'ES-CB', CastillaLM: 'ES-CM', CastillaYL: 'ES-CL', Cataluna: 'ES-CT', Extremadura: 'ES-EX', Galicia: 'ES-GA', Madrid: 'ES-MD', Murcia: 'ES-MC', Navarra: 'ES-NC', PaisVasco: 'ES-PV', Rioja: 'ES-RI', Valencia: 'ES-VC', Ceuta: 'ES-CE', Melilla: 'ES-ML' };
const calendars = {};
for (const [year, ref] of [[2026, 'BOE-A-2025-21667'], [2027, 'BOE-A-2026-21254']]) {
  const source = `https://www.boe.es/diario_boe/txt.php?id=${ref}`;
  const response = await fetch(source, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`BOE HTTP ${response.status}`);
  const html = await response.text();
  const table = html.match(/<table\b[\s\S]*?<\/table>/)?.[0];
  if (!table) throw new Error('Falta la tabla BOE');
  const regions = Object.fromEntries(Object.values(columns).map((id) => [id, new Set()]));
  const text = (s) => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const headers = [...table.match(/<thead>[\s\S]*?<\/thead>/)[0].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].slice(2).map((m) => text(m[1]).replace(/\s*\(\d\)/g, '').replace('Com. de Madrid', 'Com. Madrid'));
  const expected = ['Andalucía','Aragón','Asturias','Illes Balears','Canarias','Cantabria','Castilla-La Mancha','Castilla y León','Cataluña','Extremadura','Galicia','Com. Madrid','Región Murcia','C. Foral Navarra','País Vasco','La Rioja','Comunitat Valenciana','Ciudad de Ceuta','Ciudad de Melilla'];
  if (JSON.stringify(headers) !== JSON.stringify(expected)) throw new Error('Columnas BOE cambiadas');
  const months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  let month;
  for (const [, row] of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]));
    if (!cells.length) continue;
    if (cells.length !== 20) throw new Error('Número de columnas inesperado');
    if (months.includes(cells[0])) { month = months.indexOf(cells[0]) + 1; continue; }
    const day = cells[0].match(/^(\d{1,2})\s/)?.[1];
    if (!month || !day) throw new Error(`Fecha BOE no interpretada: ${cells[0]}`);
    const date = `${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`;
    cells.slice(1).forEach((cell, i) => {
      if (cell && !/^\*{1,3}$/.test(cell)) throw new Error(`Indicador BOE desconocido: ${cell}`);
      if (cell) regions[Object.values(columns)[i]].add(date);
    });
  }
  for (const [id, dates] of Object.entries(regions)) if (dates.size < 11 || dates.size > 14) throw new Error(`${year} ${id}: recuento inesperado ${dates.size}`);
  calendars[year] = { source, regions: Object.fromEntries(Object.entries(regions).map(([id, dates]) => [id, [...dates].sort()])) };
}
await mkdir(new URL('./data/', import.meta.url), { recursive: true });
await writeFile(new URL('./data/alcampo-holidays.json', import.meta.url), JSON.stringify(calendars, null, 2) + '\n');
console.log('Calendarios BOE 2026/2027: 19 comunidades/ciudades, columnas y recuentos verificados.');
