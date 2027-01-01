import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** URL de la portada con huella del contenido: al cambiar la imagen, el navegador no reutiliza la antigua. */
export function coverUrl(slug: string): string {
  const path = `img/spiral/${slug}.webp`;
  const hash = createHash('sha256')
    .update(readFileSync(`public/${path}`))
    .digest('hex')
    .slice(0, 8);
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}?v=${hash}`;
}
