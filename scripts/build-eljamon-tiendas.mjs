// Build the real directory templates against live public data, without loading
// every product/category in the site. Only getStaticPaths is narrowed in copies.
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const stage = path.join(root, 'outputs/eljamon-validation/src');
await mkdir(stage, { recursive: true });
for (const directory of ['components', 'data', 'lib', 'layouts', 'styles']) {
  await cp(path.join(root, 'src', directory), path.join(stage, directory), { recursive: true });
}
// Other chains can be in progress in this shared workspace. Validate El Jamón
// and its cross-chain links against Mercadona without requiring their imports.
const chains = path.join(stage, 'data/tiendasCadenas.js');
await writeFile(chains, (await readFile(chains, 'utf8')).replace(
  'export const TIENDA_IDS = Object.keys(TIENDA_CADENAS);',
  "export const TIENDA_IDS = ['eljamon', 'mercadona'];"));
const pages = path.join(stage, 'pages/supermercados');
await mkdir(pages, { recursive: true });
await cp(path.join(root, 'src/pages/supermercados/index.astro'), path.join(pages, 'index.astro'));
const directory = path.join(pages, '[store]/tiendas');
await cp(path.join(root, 'src/pages/supermercados/[store]/tiendas'), directory, { recursive: true });
async function narrow(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) await narrow(file);
    else if (entry.name.endsWith('.astro')) {
      const source = await readFile(file, 'utf8');
      await writeFile(file, source.replaceAll('TIENDA_IDS.map(', "TIENDA_IDS.filter((id) => id === 'eljamon').map("));
    }
  }
}
await narrow(directory);
const config = path.join(root, 'outputs/astro.eljamon-validation.mjs');
await writeFile(config, `import base from '../astro.config.mjs';
export default { ...base,
  srcDir: './outputs/eljamon-validation/src/',
  cacheDir: './outputs/eljamon-validation/cache/',
  outDir: './dist-eljamon/',
};\n`);
const result = spawnSync(process.execPath, [path.join(root, 'node_modules/astro/astro.js'), 'build', '--config', 'outputs/astro.eljamon-validation.mjs'], {
  cwd: root, stdio: 'inherit', env: { ...process.env, QF_OUT_DIR: 'dist-eljamon' },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
