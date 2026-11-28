/**
 * Idiomas del sitio.
 * El idioma por defecto (`defaultLocale`) se sirve en la raíz, sin prefijo, y
 * corresponde al idioma "Default" del espacio de Storyblok.
 * El resto de idiomas se sirven bajo su prefijo (p. ej. /en/) y se piden a
 * Storyblok con `language: <code>`.
 */
export const defaultLocale = "es";

export const locales = {
  es: {
    code: "es",
    label: "Español",
    path: "/",
    ogLocale: "es_ES"
  },
  en: {
    code: "en",
    label: "English",
    path: "/en/",
    ogLocale: "en_GB"
  }
};

export type LocaleCode = keyof typeof locales;

/** Idiomas que llevan prefijo en la URL (todos menos el de por defecto). */
export const prefixedLocales = (Object.keys(locales) as LocaleCode[]).filter(
  (code) => code !== defaultLocale
);
