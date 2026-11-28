/**
 * Patrón de imagen de la agencia sobre el Image Service de Storyblok (ver docs/diseno/imagenes-storyblok.md).
 *
 * - Ruta /m/<ancho>x<alto>: resize exacto por cada ancho del srcset (nunca más que el original).
 * - <picture>: AVIF (más compresión) con respaldo WebP.
 * - Calidad: AVIF 50 en la imagen LCP y 55 en el resto (sin banding visible en las fotos de Belén); WebP 68.
 * - Recorte en servidor solo si hay proporción: focal(<punto focal de Storyblok>) o, si no hay punto, /smart.
 *   La imagen del hero no lleva proporción: se pide entera y el encuadre lo hace CSS (Belén siempre entera).
 * - Mismo origen en producción (/sbimg → a.storyblok.com, rewrite de Vercel): sin conexión extra para el LCP.
 */
import { getStoryblokImageDimensions, normalizeStoryblokImageUrl } from './storyblok-image';

export interface PictureOptions {
  widths?: number[];
  ratio?: number;
  quality?: number;
  isLcp?: boolean;
}

const useProxy = () => {
  const v = (import.meta.env as any).SB_IMG_PROXY;
  return v === true || String(v) === 'true';
};

export function buildPicture(image: any, opts: PictureOptions = {}) {
  const url = normalizeStoryblokImageUrl(typeof image === 'string' ? image : image?.filename);
  if (!url) return null;
  const { widths = [480, 768, 1080, 1440, 1920], ratio, quality, isLcp = false } = opts;
  const base = url.split('/m/')[0];
  const dims = getStoryblokImageDimensions(base);
  const ow = dims?.width || 1600;
  const oh = dims?.height || 1067;
  const focus = typeof image === 'object' && image?.focus ? image.focus : '';
  const q = (format: 'avif' | 'webp') => quality ?? (format === 'avif' ? (isLcp ? 50 : 55) : 68);
  const host = (u: string) => (useProxy() ? u.replace('https://a.storyblok.com', '/sbimg') : u);

  const usable = Array.from(new Set(widths.map((w) => Math.min(w, ow)))).sort((a, b) => a - b);
  const maxW = usable[usable.length - 1];
  const build = (w: number, format: 'avif' | 'webp') => {
    const h = ratio ? Math.round(w / ratio) : 0;
    const filters = [`format(${format})`, `quality(${q(format)})`];
    if (ratio && focus) filters.push(`focal(${focus})`);
    const crop = ratio && !focus ? '/smart' : '';
    return host(`${base}/m/${w}x${h}${crop}/filters:${filters.join(':')}`);
  };
  const srcset = (format: 'avif' | 'webp') => usable.map((w) => `${build(w, format)} ${w}w`).join(', ');
  const fallbackW = usable.find((w) => w >= 1080) || maxW;
  return {
    avifSrcset: srcset('avif'),
    webpSrcset: srcset('webp'),
    src: build(fallbackW, 'webp'),
    width: maxW,
    height: ratio ? Math.round(maxW / ratio) : Math.round((maxW / ow) * oh),
  };
}

/** Anchos y sizes de la foto del hero: los usan la imagen y su preload, que deben ser idénticos. */
export const HERO_IMAGE = {
  widths: [360, 480, 560, 660, 760, 900, 1080, 1440],
  sizes: '(min-width: 768px) 45vw, calc(100vw - 40px)',
};

/**
 * Placeholder borroso en línea (data URI): la misma foto a 20 px de ancho, WebP calidad 30
 * (~100-150 bytes), con el mismo recorte que la imagen. Se descarga una sola vez en el build.
 * Nunca para la imagen LCP: esa se pinta directamente.
 */
const phCache = new Map<string, Promise<string>>();
export function blurPlaceholder(image: any, ratio?: number): Promise<string> {
  const url = normalizeStoryblokImageUrl(typeof image === 'string' ? image : image?.filename);
  if (!url || !url.includes('a.storyblok.com')) return Promise.resolve('');
  const base = url.split('/m/')[0];
  const focus = typeof image === 'object' && image?.focus ? image.focus : '';
  const w = 20, h = ratio ? Math.round(w / ratio) : 0;
  const crop = ratio && !focus ? '/smart' : '';
  const src = `${base}/m/${w}x${h}${crop}/filters:format(webp):quality(30)${ratio && focus ? `:focal(${focus})` : ''}`;
  if (!phCache.has(src)) {
    phCache.set(src, fetch(src)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((b) => `data:image/webp;base64,${Buffer.from(b).toString('base64')}`)
      .catch(() => ''));
  }
  return phCache.get(src)!;
}
