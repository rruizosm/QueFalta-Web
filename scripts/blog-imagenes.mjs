// Fotos de portada de Noticias: recorta a 16:9, redimensiona a 1600×900 y
// guarda en .webp en public/noticias/img/<nombre>.webp.
//   node scripts/blog-imagenes.mjs <foto> <nombre> [<foto> <nombre> …]
//   node scripts/blog-imagenes.mjs ~/Downloads/panettone.png panettone
// Luego, en el .mdx del artículo:
//   imagen: { src: "/noticias/img/<nombre>.webp", alt: "…" }
import sharp from 'sharp';
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
if (args.length < 2 || args.length % 2) {
  console.error('Uso: node scripts/blog-imagenes.mjs <foto> <nombre> [<foto> <nombre> …]');
  process.exit(1);
}

const dir = path.resolve('public/noticias/img');
await mkdir(dir, { recursive: true });

for (let i = 0; i < args.length; i += 2) {
  const [src, nombre] = [args[i], args[i + 1].replace(/\.webp$/, '')];
  const out = path.join(dir, `${nombre}.webp`);
  const meta = await sharp(src).metadata();
  await sharp(src)
    .rotate()
    .resize(1600, 900, { fit: 'cover', position: 'attention', withoutEnlargement: true })
    .webp({ quality: 72, effort: 6 })
    .toFile(out);
  // Copia .jpg solo para redes (og:image): WhatsApp y otros no siempre leen .webp.
  await sharp(out).jpeg({ quality: 80, mozjpeg: true }).toFile(out.replace(/\.webp$/, '.jpg'));
  const kb = Math.round((await stat(out)).size / 1024);
  const fin = await sharp(out).metadata();
  const aviso = meta.width < 1600 ? ' (original pequeño: no se amplía)' : '';
  console.log(`${nombre}: ${meta.width}×${meta.height} → ${fin.width}×${fin.height}, ${kb} KB${aviso}`);
}
