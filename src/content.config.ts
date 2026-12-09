import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Artículos de Noticias. Un .mdx por artículo; el nombre del fichero y la
// categoría (`bloque`) dan la URL: /noticias/<categoría>/<fichero>/ (ver
// src/lib/economia/bloques.js).
const economia = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/economia' }),
  schema: z.object({
    title: z.string(),
    /** Entradilla y meta description (≈150-160 caracteres). */
    description: z.string(),
    /** Categoría: supermercados (novedades de cadenas), comparativas («¿Dónde
        es más barato…?»), consejos (consejos de compra) o economia (IPC,
        inflación, impuestos de la compra). */
    bloque: z.enum(['supermercados', 'comparativas', 'consejos', 'economia']),
    /** Antetítulo corto (p. ej. «IPC»). */
    tema: z.string(),
    minutos: z.number(),
    publicado: z.string(),
    actualizado: z.string(),
    /** «En 30 segundos»: tres ideas clave. */
    resumen: z.array(z.string()).min(2).max(4),
    fuentes: z.array(z.object({ nombre: z.string(), url: z.string().url() })),
    /** Ilustración de la tarjeta en la portada. */
    ilustracion: z.enum(['barras', 'curva', 'anillos']).default('curva'),
    /** Foto de portada (tarjeta, cabecera del artículo y redes). Si falta, la
        tarjeta usa la ilustración. src en /public, 1600×900 (16:9), .webp. */
    imagen: z.object({ src: z.string(), alt: z.string(), credito: z.string().optional(), fuente: z.string().url().optional() }).optional(),
  }),
});

export const collections = { economia };
