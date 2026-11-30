import { defaultLocale, type LocaleCode } from './config';

/**
 * Textos de interfaz.
 * La fuente de verdad es Storyblok: global-config → "Textos de interfaz" (blok `interface_texts`),
 * en es/en. Este diccionario es solo la red de seguridad si un campo se deja vacío.
 * Cada clave `a.bCd` corresponde al campo `a_b_cd` del blok (p. ej. `nav.skip` → `nav_skip`).
 */
export const ui = {
  es: {
    'nav.skip': 'Saltar al contenido',
    'nav.menu': 'Menú',
    'nav.close': 'Cerrar menú',
    'nav.main': 'Principal',
    'nav.home': 'Inicio',
    'lang.label': 'Idioma',
    'lang.es': 'Español',
    'lang.en': 'English',
    'footer.social': 'Perfiles',
    'a11y.newTab': 'se abre en una pestaña nueva',
    'agenda.upcoming': 'Próximas fechas',
    'agenda.past': 'Actuaciones pasadas',
    'agenda.recent': 'Últimas actuaciones',
    'agenda.empty': 'Nuevas fechas muy pronto. Escríbeme si quieres que trabajemos juntos.',
    'agenda.all': 'Ver toda la agenda',
    'agenda.with': 'Con',
    'agenda.season': 'Temporada',
    'works.all': 'Ver todo el repertorio',
    'works.conductor': 'Dirección musical:',
    'works.video': 'Ver vídeo',
    'works.uncategorized': 'Otras producciones',
    'video.play': 'Reproducir vídeo',
    'media.videos': 'Vídeos',
    'photo.credit': 'Foto',
    'contact.email': 'Email',
    'notFound.title': 'Esta página no existe',
    'notFound.text': 'Puede que el enlace haya cambiado. Vuelve a la portada para seguir.',
    'notFound.link': 'Ir a la portada',
    'image.fallbackAlt': 'Imagen',
    'breadcrumb.label': 'Ruta de navegación',
  },
  en: {
    'nav.skip': 'Skip to content',
    'nav.menu': 'Menu',
    'nav.close': 'Close menu',
    'nav.main': 'Main',
    'nav.home': 'Home',
    'lang.label': 'Language',
    'lang.es': 'Español',
    'lang.en': 'English',
    'footer.social': 'Profiles',
    'a11y.newTab': 'opens in a new tab',
    'agenda.upcoming': 'Upcoming dates',
    'agenda.past': 'Past performances',
    'agenda.recent': 'Recent performances',
    'agenda.empty': 'New dates coming soon. Write to me if you would like to work together.',
    'agenda.all': 'See the full calendar',
    'agenda.with': 'With',
    'agenda.season': 'Season',
    'works.all': 'See the full repertoire',
    'works.conductor': 'Conductor:',
    'works.video': 'Watch the video',
    'works.uncategorized': 'Other productions',
    'video.play': 'Play video',
    'media.videos': 'Videos',
    'photo.credit': 'Photo',
    'contact.email': 'Email',
    'notFound.title': 'This page does not exist',
    'notFound.text': 'The link may have changed. Head back to the home page to continue.',
    'notFound.link': 'Go to the home page',
    'image.fallbackAlt': 'Image',
    'breadcrumb.label': 'Breadcrumb',
  },
} as const;

export type UiKey = keyof (typeof ui)[typeof defaultLocale];

/** `nav.skip` → `nav_skip`, `notFound.title` → `not_found_title`. */
export const fieldFor = (key: string) => key.replace(/\./g, '_').replace(/([A-Z])/g, '_$1').toLowerCase();

// Textos que llegan de Storyblok, por idioma. El build estático genera las páginas de una en una
// y todas las de un idioma comparten el mismo global-config, así que basta un registro por idioma.
const fromCms: Partial<Record<LocaleCode, Record<string, string>>> = {};

/** Registra los textos de interfaz del global-config (se llama al resolver cada página). */
export function setInterfaceTexts(lang: LocaleCode, blok: any) {
  if (blok && typeof blok === 'object') fromCms[lang] = blok;
}

export function useTranslations(lang: LocaleCode) {
  return function t(key: UiKey): string {
    const cms = fromCms[lang]?.[fieldFor(key)];
    if (typeof cms === 'string' && cms.trim()) return cms;
    return (ui[lang] as any)?.[key] || ui[defaultLocale][key];
  };
}
