// Regenera src/data/macro-snapshot.js, la copia de respaldo de las series del
// blog (INE y BCE) que usa src/lib/macro.js si una API no responde al compilar.
// Uso: node scripts/macro-snapshot.mjs
import { writeFile } from 'node:fs/promises';
import { SERIES, fetchSerieDirecta } from '../src/lib/macro.js';

const series = {};
for (const id of Object.keys(SERIES)) {
  try {
    series[id] = await fetchSerieDirecta(id);
    console.log(`${id.padEnd(16)} ${series[id].length} puntos, último ${series[id].at(-1)?.t}`);
  } catch (err) {
    console.error(`${id}: ${err.message}`);
    process.exitCode = 1;
  }
}
const out = `// Generado por scripts/macro-snapshot.mjs el ${new Date().toISOString()}. No editar a mano.\n`
  + `export const SNAPSHOT = ${JSON.stringify({ generado: new Date().toISOString(), series })};\n`;
await writeFile(new URL('../src/data/macro-snapshot.js', import.meta.url), out);
