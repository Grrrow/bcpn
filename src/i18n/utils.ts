import { locales, defaultLocale, prefixedLocales, type LocaleCode } from './config';

/**
 * Extrae el código de idioma a partir de la URL.
 * Si la ruta empieza por el prefijo de un idioma secundario (p. ej. /en/), devuelve ese idioma.
 * En caso contrario, devuelve el idioma por defecto.
 */
export function getLocaleFromUrl(url: URL | string): LocaleCode {
  const pathname = typeof url === 'string' ? new URL(url, 'http://localhost').pathname : url.pathname;

  for (const code of prefixedLocales) {
    if (pathname === `/${code}` || pathname.startsWith(`/${code}/`)) {
      return code;
    }
  }

  return defaultLocale;
}

/**
 * Quita el prefijo de idioma de un slug sin barra inicial (p. ej. "en/biography" -> "biography").
 * Devuelve "" para la portada de cualquier idioma.
 */
export function stripLocaleFromSlug(slug: string): string {
  for (const code of prefixedLocales) {
    if (slug === code) return '';
    if (slug.startsWith(`${code}/`)) return slug.slice(code.length + 1);
  }
  return slug;
}

/**
 * Construye una ruta de URL localizada.
 * Elimina cualquier prefijo de idioma existente y añade el prefijo del nuevo idioma.
 */
export function getLocalizedPath(path: string, locale: LocaleCode): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const basePath = `/${stripLocaleFromSlug(normalizedPath.replace(/^\//, ''))}`;

  if (locale === defaultLocale) {
    return basePath;
  }

  const prefix = locales[locale].path.replace(/\/$/, '');
  return basePath === '/' ? `${prefix}/` : `${prefix}${basePath}`;
}

/** Indica si la ruta es la portada de algún idioma ("/", "/en", "/en/"). */
export function isHomePath(pathname: string): boolean {
  return stripLocaleFromSlug(pathname.replace(/^\/+|\/+$/g, '')) === '';
}
