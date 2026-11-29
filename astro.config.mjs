// @ts-check
import { defineConfig } from 'astro/config';
import { storyblok } from '@storyblok/astro';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import vercel from '@astrojs/vercel';
import { storyblokComponents } from './src/storyblok/components.ts';

const env = loadEnv('', process.cwd(), '');

// El bridge de Storyblok (editor visual) solo se inyecta en desarrollo o en un build de
// previsualización (STORYBLOK_DRAFT=true). En producción no se envía nada de JS de Storyblok.
const isDev = process.argv.includes('dev');
const isDraftBuild = (process.env.STORYBLOK_DRAFT || env.STORYBLOK_DRAFT) === 'true';
// Web no indexable (noindex + robots Disallow): siempre con borradores, o si SITE_NOINDEX=true
// (p. ej. producción en *.vercel.app antes de tener dominio).
// Imágenes de Storyblok servidas desde el propio dominio (/sbimg → a.storyblok.com, rewrite de Vercel):
// sin conexión extra a otro origen para la imagen LCP. En Vercel siempre; en local, con SB_IMG_PROXY=true.
const imgProxy = process.env.VERCEL === '1' || (process.env.SB_IMG_PROXY || env.SB_IMG_PROXY) === 'true';
const noindexEnv = process.env.SITE_NOINDEX || env.SITE_NOINDEX;
// SITE_NOINDEX=false explícito permite medir el SEO de un build de borrador (solo en local; nunca en Vercel)
const isNoindex = noindexEnv === 'false' && !process.env.VERCEL ? false : isDraftBuild || noindexEnv === 'true';
// Rama preview (Visual Editor): renderizado bajo demanda en Vercel, lee el borrador en cada petición
// y carga el Storyblok Bridge para editar en vivo. Producción (main) sigue siendo estática.
const isPreviewSSR = (process.env.PREVIEW_SSR || env.PREVIEW_SSR) === 'true';
const enableBridge = isDev || isPreviewSSR || (process.env.STORYBLOK_BRIDGE || env.STORYBLOK_BRIDGE) === 'true';

// https://astro.build/config
export default defineConfig({
  // CSS en línea: sin hojas de estilo que bloqueen el primer pintado
  build: { inlineStylesheets: 'always' },
  output: isPreviewSSR ? 'server' : 'static',
  ...(isPreviewSSR ? { adapter: vercel() } : {}),
  site: process.env.PUBLIC_SITE_URL || env.PUBLIC_SITE_URL || 'https://example.com',
  integrations: [
    storyblok({
      accessToken: process.env.STORYBLOK_TOKEN || env.STORYBLOK_TOKEN,
      components: storyblokComponents,
      enableFallbackComponent: true,
      bridge: enableBridge,
      livePreview: isPreviewSSR,
      apiOptions: {
        region: 'eu', // or 'us'
      },
    }),
    sitemap({
      filter: (page) => {
        // Exclude internal configuration pages
        if (page.includes('/settings/')) return false;
        // Noticias desactivadas por ahora
        if (/\/news(\/|$)/.test(page)) return false;
        // Exclude explicit /home routes if using root redirect
        if (page.endsWith('/home/') || page.endsWith('/home')) return false;
        return true;
      },
      i18n: {
        defaultLocale: 'es',
        locales: {
          en: 'en',
          es: 'es',
        },
      },
    }),
  ],
  vite: {
    define: {
      'import.meta.env.STORYBLOK_DRAFT': JSON.stringify(isDraftBuild),
      'import.meta.env.SITE_NOINDEX': JSON.stringify(isNoindex),
      'import.meta.env.SB_IMG_PROXY': JSON.stringify(imgProxy),
      'import.meta.env.PREVIEW_SSR': JSON.stringify(isPreviewSSR),
    },
    plugins: [basicSsl()],
    server: {
      https: true,
      headers: {
        'Access-Control-Allow-Private-Network': 'true',
      },
      cors: {
        origin: 'https://app.storyblok.com',
        credentials: true,
      },
    },
  },
});

