import { useStoryblokApi } from '@storyblok/astro';
import { defaultLocale, type LocaleCode } from '../i18n/config';

/** Borradores en desarrollo, en el editor visual (`?_storyblok`) o en un build con STORYBLOK_DRAFT=true. */
export function getStoryblokVersion(url: URL): 'draft' | 'published' {
  const draftBuild = (import.meta.env as any).STORYBLOK_DRAFT === true || (import.meta.env as any).STORYBLOK_DRAFT === 'true';
  return url.searchParams.has('_storyblok') || import.meta.env.DEV || draftBuild ? 'draft' : 'published';
}

export function getLanguageParam(locale: LocaleCode): string {
  return locale === defaultLocale ? 'default' : locale;
}

const cache = new Map<string, Promise<any>>();

/** Pide una historia una sola vez por build (p. ej. la agenda desde la home). */
export function fetchStoryCached(slug: string, locale: LocaleCode, version: 'draft' | 'published') {
  const key = `${slug}|${locale}|${version}`;
  // En la preview bajo demanda no se cachea: cada petición debe ver el último borrador
  if ((import.meta.env as any).PREVIEW_SSR === true) cache.delete(key);
  if (!cache.has(key)) {
    const api = useStoryblokApi();
    cache.set(
      key,
      api
        .get(`cdn/stories/${slug}`, { version, language: getLanguageParam(locale) })
        .then((r: any) => r.data.story)
        .catch(() => null)
    );
  }
  return cache.get(key)!;
}

/** Convierte un campo multilink de Storyblok en href (sin localizar). */
export function linkHref(link: any): string {
  if (!link) return '';
  if (link.linktype === 'email' && link.email) return `mailto:${link.email}`;
  const url = link.url || link.cached_url || '';
  if (!url) return '';
  if (/^(https?:|mailto:|tel:|#)/.test(url)) return url;
  const cleaned = url.split('/').filter(Boolean).filter((s: string) => s !== 'home').join('/');
  return cleaned ? `/${cleaned}/` : '/';
}

export function isExternal(href: string) {
  return /^https?:/.test(href);
}

/** Alt, título y crédito de un asset en el idioma pedido (meta_data guarda las traducciones). */
export function assetMeta(asset: any, locale: string) {
  const md = asset?.meta_data || {};
  const pick = (k: string) => (locale !== 'es' && md[`${k}__i18n__${locale}`]) || md[k] || asset?.[k] || '';
  return {
    alt: pick('alt'),
    title: pick('title'),
    credit: (md.copyright || asset?.copyright || '').replace(/^©\s*/, ''),
  };
}
