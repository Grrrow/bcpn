import type { APIRoute } from 'astro';
import { useStoryblokApi } from '@storyblok/astro';
import { linkHref, isExternal } from '../utils/storyblok';

/**
 * /llms.txt (https://llmstxt.org): resumen en texto plano para asistentes de IA.
 * Se genera en el build desde Global config (Site identity, menú y perfiles), en español y en inglés:
 * solo datos ya publicados en la web, nada inventado. No lo carga ninguna página: no afecta a Lighthouse.
 */
export const GET: APIRoute = async ({ site }) => {
  const draft = (import.meta.env as any).STORYBLOK_DRAFT === true || (import.meta.env as any).STORYBLOK_DRAFT === 'true' || import.meta.env.DEV;
  const version = draft ? 'draft' : 'published';
  const api = useStoryblokApi();
  const load = async (language: string) => {
    try {
      const { data } = await api.get('cdn/stories/global-config', { version, language });
      return data?.story?.content || {};
    } catch {
      return {};
    }
  };
  const [es, en] = await Promise.all([load('default'), load('en')]);
  const abs = (path: string) => new URL(path.replace(/^\//, ''), site).href;
  const idEs = es.site_identity?.[0] || {};
  const idEn = en.site_identity?.[0] || {};
  const name = idEs.person_name || idEs.site_name || 'Belén Castillo';

  // Páginas principales: las del menú (mismo orden), en los dos idiomas
  const nav = (es.header?.[0]?.navigation || []).filter((n: any) => n.component === 'navigation_item');
  const navEn = en.header?.[0]?.navigation || [];
  const pages = nav
    .map((n: any, i: number) => {
      const href = linkHref(n.link);
      if (!href || isExternal(href)) return null;
      const label = n.label;
      const labelEn = navEn[i]?.label || label;
      return `- [${label}](${abs(href)}) · [${labelEn}](${abs(`/en${href}`)})`;
    })
    .filter(Boolean);

  const profiles = (es.social_profiles || [])
    .map((p: any) => (typeof p.url === 'string' && /^https?:/.test(p.url) ? `- [${p.label || p.platform || p.url}](${p.url})` : null))
    .filter(Boolean);

  const lines = [
    `# ${name}`,
    '',
    idEs.short_bio ? `> ${idEs.short_bio}` : '',
    idEn.short_bio && idEn.short_bio !== idEs.short_bio ? `> ${idEn.short_bio}` : '',
    '',
    [idEs.person_job_title, idEs.birth_place && `Nacimiento: ${idEs.birth_place}`].filter(Boolean).join('. ') + '.',
    '',
    '## Páginas · Pages',
    `- [Inicio](${abs('/')}) · [Home](${abs('/en/')})`,
    ...pages,
    '',
    ...(profiles.length ? ['## Perfiles oficiales · Official profiles', ...profiles, ''] : []),
    `Contacto y contratación · Contact and bookings: ${abs('/contact/')}`,
    '',
  ];
  return new Response(lines.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
