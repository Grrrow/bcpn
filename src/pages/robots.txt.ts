import type { APIRoute } from 'astro';
import { useStoryblokApi } from '@storyblok/astro';

/**
 * robots.txt generado en el build.
 * - Indexación según Global config → "enable_indexing" (si se desactiva, se bloquea todo).
 * - La URL del sitemap sale del dominio configurado (PUBLIC_SITE_URL).
 */
export const GET: APIRoute = async ({ site }) => {
  const draft = (import.meta.env as any).STORYBLOK_DRAFT === true || (import.meta.env as any).STORYBLOK_DRAFT === 'true' || import.meta.env.DEV;
  let indexing = true;
  try {
    const { data } = await useStoryblokApi().get('cdn/stories/global-config', { version: draft ? 'draft' : 'published' });
    indexing = data?.story?.content?.enable_indexing !== false;
  } catch {
    // Sin global-config: se permite indexar (comportamiento por defecto)
  }
  if (String((import.meta.env as any).SITE_NOINDEX) === 'true') indexing = false; // preview o sin dominio
  const sitemap = new URL('sitemap-index.xml', site).href;
  const body = indexing
    ? `User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`
    : `User-agent: *\nDisallow: /\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
