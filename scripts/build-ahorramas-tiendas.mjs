// Render the real directory templates with live public data. Only the staged
// route list is narrowed; loaders and shared components remain unchanged.
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
// Other directory integrations can be in progress in this shared workspace.
// Exclude only chains with zero public rows, in the validation copy only.
process.loadEnvFile(path.join(root, '.env'));
const { TIENDA_IDS } = await import('../src/data/tiendasCadenas.js');
const availability = await Promise.all(TIENDA_IDS.map(async (id) => {
  const { TIENDA_CADENAS } = await import('../src/data/tiendasCadenas.js');
  const chain = TIENDA_CADENAS[id].dbChain ?? id;
  const response = await fetch(`${process.env.PUBLIC_SUPABASE_URL}/rest/v1/stores?select=chain&chain=eq.${chain}&published=eq.true&limit=1`, {
    headers: { apikey: process.env.PUBLIC_SUPABASE_ANON_KEY },
  });
  if (!response.ok) throw new Error(`No se pudo verificar ${id}: HTTP ${response.status}`);
  return { id, available: (await response.json()).length > 0 };
}));
if (!availability.find((x) => x.id === 'ahorramas')?.available) throw new Error('Ahorramás todavía no tiene datos públicos');
const omitted = availability.filter((x) => !x.available).map((x) => x.id);
if (omitted.length) console.log(`Solo en la validación se omiten cadenas sin datos: ${omitted.join(', ')}`);
const stage = path.join(root, 'outputs/ahorramas-validation/src');
await mkdir(stage, { recursive: true });
for (const dir of ['components', 'data', 'lib', 'layouts', 'styles']) await cp(path.join(root, 'src', dir), path.join(stage, dir), { recursive: true });
const loader = path.join(stage, 'lib/tiendas.js');
await writeFile(loader, (await readFile(loader, 'utf8')).replace('TIENDA_IDS.map(', `TIENDA_IDS.filter((id) => !${JSON.stringify(omitted)}.includes(id)).map(`));
const pages = path.join(stage, 'pages/supermercados');
await mkdir(pages, { recursive: true });
await cp(path.join(root, 'src/pages/supermercados/index.astro'), path.join(pages, 'index.astro'));
const directory = path.join(pages, '[store]/tiendas');
await cp(path.join(root, 'src/pages/supermercados/[store]/tiendas'), directory, { recursive: true });
async function narrow(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) await narrow(file);
    else if (entry.name.endsWith('.astro')) await writeFile(file, (await readFile(file, 'utf8')).replaceAll('TIENDA_IDS.map(', "TIENDA_IDS.filter((id) => id === 'ahorramas').map("));
  }
}
await narrow(directory);
await writeFile(path.join(root, 'outputs/astro.ahorramas-validation.mjs'), `import base from '../astro.config.mjs';
export default { ...base, srcDir: './outputs/ahorramas-validation/src/', cacheDir: './outputs/ahorramas-validation/cache/', outDir: './dist-ahorramas/' };\n`);
const result = spawnSync(process.execPath, [path.join(root, 'node_modules/astro/astro.js'), 'build', '--config', 'outputs/astro.ahorramas-validation.mjs'], {
  cwd: root, stdio: 'inherit', env: { ...process.env, QF_OUT_DIR: 'dist-ahorramas' },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
