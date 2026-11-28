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
    ...(opts.sameAs && opts.sameAs.length > 0 && { sameAs: opts.sameAs }),
  };
}

export function generateWebSiteSchema(name: string, locale: LocaleCode) {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID(),
    url: buildAbsoluteUrl('/'),
    name,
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
