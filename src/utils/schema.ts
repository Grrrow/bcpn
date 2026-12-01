/**
 * Datos estructurados (JSON-LD).
 * La entidad Person es la pieza central del SEO de la artista: se enlaza con @id desde
 * WebSite y desde cada Event, y declara sus perfiles externos en sameAs.
 */
import type { LocaleCode } from '../i18n/config';
import { buildAbsoluteUrl, getAbsoluteAssetUrl } from './urls';
import { getEventEndDate, isPublicEvent } from './events';

export const PERSON_ID = () => `${buildAbsoluteUrl('/')}#person`;
export const WEBSITE_ID = () => `${buildAbsoluteUrl('/')}#website`;

/** Líneas de un textarea de Storyblok (una por línea, sin vacías). */
const lines = (v?: string) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);

/**
 * Entidad Person. Todos los datos salen de global-config → site_identity (editable en Storyblok);
 * si un campo está vacío, la propiedad no se emite.
 */
export function generatePersonSchema(opts: {
  name: string;
  locale: LocaleCode;
  description?: string;
  image?: string;
  jobTitle?: string;
  sameAs?: string[];
  identity?: any;
}) {
  const id = opts.identity || {};
  const alternateName = lines(id.alternate_names);
  const knowsAbout = lines(id.knows_about);
  const award = lines(id.awards);
  const alumniOf = lines(id.alumni_of).map((name) => ({ '@type': 'CollegeOrUniversity', name }));
  // Oficios (una línea cada uno): "Pianista acompañante", "Maestra repetidora (correpetidora)"…
  const hasOccupation = lines(id.occupations).map((name) => ({ '@type': 'Occupation', name }));
  return {
    '@type': 'Person',
    '@id': PERSON_ID(),
    name: opts.name,
    ...(alternateName.length && { alternateName }),
    url: buildAbsoluteUrl('/'),
    ...(opts.image && { image: getAbsoluteAssetUrl(opts.image) }),
    ...(opts.jobTitle && { jobTitle: opts.jobTitle }),
    ...(opts.description && { description: opts.description }),
    ...(id.nationality && { nationality: { '@type': 'Country', name: id.nationality } }),
    ...(id.birth_place && { birthPlace: { '@type': 'Place', name: id.birth_place } }),
    ...(knowsAbout.length && { knowsAbout }),
    ...(award.length && { award }),
    ...(alumniOf.length && { alumniOf }),
    ...(hasOccupation.length && { hasOccupation }),
    ...(opts.sameAs && opts.sameAs.length > 0 && { sameAs: opts.sameAs }),
  };
}

/**
 * WebSite. `name` es el nombre que Google muestra como nombre del sitio en los resultados;
 * `alternateName` le da variantes (sin tilde, con segundo apellido, con la profesión).
 */
export function generateWebSiteSchema(name: string, locale: LocaleCode, alternateNames: string[] = []) {
  const alternateName = [...new Set(alternateNames.map((n) => n.trim()).filter((n) => n && n !== name))];
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID(),
    url: buildAbsoluteUrl('/'),
    name,
    ...(alternateName.length && { alternateName }),
    inLanguage: locale,
    publisher: { '@id': PERSON_ID() },
    about: { '@id': PERSON_ID() },
  };
}

export function generateBreadcrumbSchema(items: { name: string; item: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.name, item: b.item })),
  };
}

/** Evento musical a partir de un event_highlight_item. */
export function generateEventSchema(item: any, startDate: Date | null, isPast: boolean) {
  // Los eventos sin anunciar nunca entran en los datos estructurados
  if (!startDate || !item?.title || !isPublicEvent(item)) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const end = getEventEndDate(item);
  const type = item.event_type === 'production' ? 'TheaterEvent' : item.event_type === 'other' ? 'Event' : 'MusicEvent';
  const hasTime = /\d{1,2}:\d{2}/.test(item.sort_date || '') && !/00:00/.test(item.sort_date || '');
  const iso = hasTime
    ? `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-${pad(startDate.getDate())}T${pad(startDate.getHours())}:${pad(startDate.getMinutes())}`
    : `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-${pad(startDate.getDate())}`;
  const performers: any[] = [{ '@id': PERSON_ID() }];
  if (item.performers) {
    String(item.performers)
      .split(/[,;]| y | and /)
      .map((s: string) => s.replace(/\(.*?\)/g, '').trim())
      .filter(Boolean)
      .forEach((name: string) => performers.push({ '@type': 'Person', name }));
  }
  const url = item.details_link?.url || item.details_link?.cached_url;
  return {
    '@type': type,
    name: item.title,
    startDate: iso,
    ...(end && { endDate: day(end) }),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: item.venue || item.subtitle || item.location_label || '',
      address: { '@type': 'PostalAddress', addressLocality: item.location_label || '' },
    },
    performer: performers,
    ...(item.composer && {
      workPerformed: { '@type': 'MusicComposition', name: item.title, composer: { '@type': 'Person', name: item.composer } },
    }),
    ...(item.organizer && {
      organizer: { '@type': 'Organization', name: String(item.organizer).replace(/^(en colaboración con|in collaboration with)\s+/i, '') },
    }),
    ...(item.description && { description: item.description }),
    ...(url && /^https?:/.test(url) && !isPast && { url }),
  };
}

export function graph(nodes: any[]) {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) });
}

/**
 * Nodo de la página (WebPage / ProfilePage / CollectionPage / ContactPage) con su BreadcrumbList.
 * Enlaza la página con el WebSite y con la Person (@id) para que Google entienda que todo el
 * sitio trata de la artista. En Repertorio añade la lista de obras (ópera y zarzuela) como ItemList.
 */
export function generatePageNodes(opts: {
  component: string;
  url: string;
  name: string;
  description?: string;
  locale: LocaleCode;
  homeName: string;
  homeUrl: string;
  isHome: boolean;
  dateModified?: string;
  works?: { name: string; composer?: string }[];
}) {
  const type =
    opts.isHome || opts.component === 'biography_page' ? 'ProfilePage'
      : opts.component === 'contact_page' ? 'ContactPage'
        : ['agenda_page', 'works_catalog_page', 'media_page'].includes(opts.component) ? 'CollectionPage'
          : 'WebPage';
  const pageId = `${opts.url}#webpage`;
  const crumbs = opts.isHome ? null : generateBreadcrumbSchema([
    { name: opts.homeName, item: opts.homeUrl },
    { name: opts.name, item: opts.url },
  ]);
  const works = (opts.works || []).filter((w) => w.name);
  const page: any = {
    '@type': type,
    '@id': pageId,
    url: opts.url,
    name: opts.name,
    ...(opts.description && { description: opts.description }),
    inLanguage: opts.locale,
    isPartOf: { '@id': WEBSITE_ID() },
    about: { '@id': PERSON_ID() },
    ...(type === 'ProfilePage' && { mainEntity: { '@id': PERSON_ID() } }),
    ...(opts.dateModified && { dateModified: opts.dateModified }),
    ...(crumbs && { breadcrumb: { '@id': `${opts.url}#breadcrumb` } }),
    ...(works.length && {
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: works.map((w, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: { '@type': 'MusicComposition', name: w.name, ...(w.composer && { composer: { '@type': 'Person', name: w.composer } }) },
        })),
      },
    }),
  };
  return crumbs ? [page, { ...crumbs, '@id': `${opts.url}#breadcrumb` }] : [page];
}
