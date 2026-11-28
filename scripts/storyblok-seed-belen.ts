import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import StoryblokClient from 'storyblok-js-client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load environment variables manually
const envPath = path.join(rootDir, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach((line) => {
    const match = line.match(/^([^#][^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^['"]|['"]$/g, '');
      if (!process.env[key]) process.env[key] = value;
    }
  });
}

const SPACE_ID = process.env.STORYBLOK_SPACE_ID?.replace(/^#/, '').trim();
const MANAGEMENT_TOKEN = process.env.STORYBLOK_MANAGEMENT_TOKEN?.trim();

if (!SPACE_ID || !MANAGEMENT_TOKEN) {
  console.error('❌ Missing STORYBLOK_SPACE_ID or STORYBLOK_MANAGEMENT_TOKEN in .env');
  process.exit(1);
}

const Storyblok = new StoryblokClient({
  oauthToken: MANAGEMENT_TOKEN,
});

async function getStoryBySlug(slug: string) {
  try {
    const response = await Storyblok.get(`spaces/${SPACE_ID}/stories`, {
      with_slug: slug,
    });
    return response.data.stories[0];
  } catch (error) {
    console.error(`Error finding story ${slug}:`, error);
    return null;
  }
}

async function updateStory(storyId: number, name: string, content: any) {
  try {
    await Storyblok.put(`spaces/${SPACE_ID}/stories/${storyId}`, {
      story: {
        name,
        content,
      },
      publish: 1,
    });
    console.log(`✅ Story updated and published: ${name} (ID: ${storyId})`);
  } catch (error: any) {
    console.error(`❌ Error updating story ID ${storyId}:`, error.response?.data || error.message);
  }
}

async function main() {
  console.log(`==========================================`);
  console.log(`🎹 Configurando Secciones Belén Castillo Pianista...`);
  console.log(`Secciones activas: Biografía, Agenda, Media, Contacto`);
  console.log(`Space ID: ${SPACE_ID}`);
  console.log(`==========================================\n`);

  // 1. GLOBAL SETTINGS (Navegación centrada en las 4 secciones principales)
  const globalStory = await getStoryBySlug('global-config') || await getStoryBySlug('settings/global-config');
  if (globalStory) {
    console.log('Actualizando Configuración Global (Header y Footer)...');
    const globalContent = {
      component: 'global_config',
      site_identity: [
        {
          component: 'site_identity',
          site_name: 'Belén Castillo',
          tagline: 'Pianista & Concertista',
        },
      ],
      header: [
        {
          component: 'header_config',
          brand_text: 'BELÉN CASTILLO',
          sticky_header: true,
          show_language_switcher: true,
          navigation: [
            {
              component: 'navigation_item',
              label: 'Biografía',
              link: { cached_url: 'biography' },
            },
            {
              component: 'navigation_item',
              label: 'Agenda',
              link: { cached_url: 'agenda' },
            },
            {
              component: 'navigation_item',
              label: 'Media',
              link: { cached_url: 'media' },
            },
            {
              component: 'navigation_item',
              label: 'Contacto',
              link: { cached_url: 'contact' },
            },
          ],
        },
      ],
      footer: [
        {
          component: 'footer_config',
          copyright_text: '© 2026 Belén Castillo. Todos los derechos reservados.',
        },
      ],
      default_locale: 'es',
      enable_indexing: true,
      enable_language_switcher: true,
    };
    await updateStory(globalStory.id, 'Global Settings', globalContent);
  }

  // 2. HOME PAGE (Hero, Próximos Conciertos, Reflexión Artística)
  const homeStory = await getStoryBySlug('home');
  if (homeStory) {
    console.log('Actualizando Portada (Home)...');
    const homeContent = {
      component: 'page',
      title: 'Belén Castillo — Pianista',
      description: 'Página oficial de la pianista clásica y concertista Belén Castillo. Biografía, agenda de conciertos, grabaciones y contacto.',
      body: [
        {
          component: 'home_hero_section',
          eyebrow: 'Pianista & Concertista',
          title: 'Belén Castillo',
          description: 'Sensibilidad poética, virtuosismo técnico y una profunda conexión expresiva con el gran repertorio para piano clásico y contemporáneo.',
          cta_text: 'Ver Próximos Conciertos',
          cta_link: { cached_url: 'agenda' },
        },
        {
          component: 'upcoming_highlights_section',
          eyebrow: 'Agenda & Temporada',
          title: 'Próximas Actuaciones',
          subtitle: 'Recitales a solo y conciertos como solista con orquesta para la temporada 2026 / 2027.',
          cta_label: 'Ver Agenda Completa',
          cta_link: { cached_url: 'agenda' },
          max_items: '3',
          layout_variant: 'editorial_list',
          theme: 'light',
          items: [
            {
              component: 'event_highlight_item',
              title: 'Recital de Piano: Chopin, Granados & Albéniz',
              subtitle: 'Auditorio Nacional de Música — Sala de Cámara',
              location_label: 'Madrid, España',
              date_label: '18 Dic 2026',
              date_sublabel: '20:00 h',
              sort_date: '2026-12-18 20:00',
              status: 'upcoming',
              details_label: 'Detalles del Concierto',
              details_link: { cached_url: 'agenda' },
            },
            {
              component: 'event_highlight_item',
              title: 'Rachmaninov: Concierto para Piano No. 2 en Do menor',
              subtitle: 'Orquesta Sinfónica — Temporada de Abono',
              location_label: 'Barcelona, España',
              date_label: '24 Ene 2027',
              date_sublabel: '19:30 h',
              sort_date: '2027-01-24 19:30',
              status: 'upcoming',
              details_label: 'Detalles del Concierto',
              details_link: { cached_url: 'agenda' },
            },
            {
              component: 'event_highlight_item',
              title: 'Manuel de Falla: Noches en los Jardines de España',
              subtitle: 'Festival Internacional de Música y Danza',
              location_label: 'Granada, España',
              date_label: '15 Feb 2027',
              date_sublabel: '21:00 h',
              sort_date: '2027-02-15 21:00',
              status: 'upcoming',
              details_label: 'Detalles del Concierto',
              details_link: { cached_url: 'agenda' },
            },
          ],
        },
        {
          component: 'editorial_text_section',
          title: 'La Música como Conversación Íntima',
          text_width: 'medium',
          alignment: 'center',
          text: {
            type: 'doc',
            content: [
              {
                type: 'paragraph',
                content: [
                  {
                    type: 'text',
                    text: '«El piano es una orquesta completa capaz de respirar, cantar y evocar los paisajes más sutiles de la emoción humana. Cada concierto es una búsqueda compartida de belleza, silencio y verdad sonora.»',
                  },
                ],
              },
            ],
          },
        },
      ],
    };
    await updateStory(homeStory.id, 'Home', homeContent);
  }

  // 3. BIOGRAFÍA
  const bioStory = await getStoryBySlug('biography');
  if (bioStory) {
    console.log('Actualizando Sección Biografía...');
    const bioContent = {
      component: 'biography_page',
      title: 'Biografía',
      page_theme: 'editorial',
      show_header: true,
      show_footer: true,
      body: [
        {
          component: 'biography_hero_section',
          title: 'Belén Castillo',
          intro: 'Pianista española aclamada por su madurez interpretativa, su sonido cálido y su refinada destreza técnica.',
          heading_level: 'h1',
          is_lcp: true,
        },
        {
          component: 'editorial_text_section',
          title: 'Trayectoria y Vocación Pianística',
          text_width: 'medium',
          alignment: 'left',
          text: {
            type: 'doc',
            content: [
              {
                type: 'paragraph',
                content: [
                  {
                    type: 'text',
                    text: 'Iniciada en el piano desde su temprana infancia, Belén Castillo completó sus estudios superiores de interpretación con las máximas calificaciones en destacados conservatorios y centros de perfeccionamiento en Europa. Su rigor analítico y su instinto poético la han llevado a actuar en importantes salas de concierto y ciclos de recitales.',
                  },
                ],
              },
              {
                type: 'paragraph',
                content: [
                  {
                    type: 'text',
                    text: 'Su repertorio dialoga con soltura entre las grandes obras de Bach, Mozart y Beethoven, la exaltación romántica de Chopin y Schumann, y la rica herencia del nacionalismo e impresionismo musical con Falla, Granados, Albéniz y Ravel.',
                  },
                ],
              },
            ],
          },
        },
        {
          component: 'career_highlights_section',
          title: 'Hitos Artísticos',
          items: [
            {
              component: 'career_highlight_item',
              date_label: '2026',
              role_label: 'Solista & Recitales',
              description: 'Temporada de recitales de piano solo y presentaciones como solista con orquestas sinfónicas en España y Europa.',
            },
            {
              component: 'career_highlight_item',
              date_label: '2024 - 2025',
              role_label: 'Proyecto Discográfico',
              description: 'Grabación de obras maestras del repertorio pianístico español y romántico.',
            },
            {
              component: 'career_highlight_item',
              date_label: '2022',
              role_label: 'Reconocimiento y Premios',
              description: 'Primer premio en certámenes nacionales e internacionales de interpretación de piano.',
            },
          ],
        },
      ],
    };
    await updateStory(bioStory.id, 'Biography', bioContent);
  }

  // 4. AGENDA
  const agendaStory = await getStoryBySlug('agenda');
  if (agendaStory) {
    console.log('Actualizando Sección Agenda...');
    const agendaContent = {
      component: 'agenda_page',
      title: 'Agenda de Conciertos',
      intro: 'Calendario de recitales de piano, compromisos orquestales y actuaciones en directo de Belén Castillo.',
      page_theme: 'editorial',
      show_header: true,
      show_footer: true,
      events_section: [
        {
          component: 'agenda_events_section',
          layout_variant: 'full_agenda_list',
        },
      ],
    };
    await updateStory(agendaStory.id, 'Agenda', agendaContent);
  }

  // 5. MEDIA
  const mediaStory = await getStoryBySlug('media');
  if (mediaStory) {
    console.log('Actualizando Sección Media...');
    const mediaContent = {
      component: 'media_page',
      title: 'Media & Galería',
      intro: 'Selección de actuaciones en vídeo, proyectos discográficos y fotografías de recitales.',
      page_theme: 'editorial',
      show_header: true,
      show_footer: true,
      categories: 'VÍDEOS, DISCOGRAFÍA, FOTOS',
      media_items: [
        {
          component: 'media_card',
          category: 'VÍDEOS',
          title: 'Frédéric Chopin — Balada No. 1 en Sol menor, Op. 23',
          subtitle: 'Recital en Directo',
          media_type: 'video',
          card_style: 'video_feature',
          card_size: 'large',
          duration: '09:40',
          cta_label: 'Ver Actuación',
        },
        {
          component: 'media_card',
          category: 'VÍDEOS',
          title: 'Enrique Granados — Quejas, o la Maja y el Ruiseñor',
          subtitle: 'Auditorio Nacional de Música',
          media_type: 'video',
          card_style: 'video_feature',
          card_size: 'medium',
          duration: '06:15',
          cta_label: 'Ver Actuación',
        },
        {
          component: 'media_card',
          category: 'DISCOGRAFÍA',
          title: 'Obras Maestras del Piano Español: Albéniz & Granados',
          subtitle: 'Grabación de Estudio',
          media_type: 'release',
          card_style: 'album_square',
          card_size: 'medium',
          duration: 'Álbum Completo',
          cta_label: 'Escuchar Álbum',
        },
        {
          component: 'media_card',
          category: 'FOTOS',
          title: 'Retratos de Escena & Conciertos',
          subtitle: 'Galería Fotográfica Oficial',
          media_type: 'photo',
          card_style: 'photo_portrait',
          card_size: 'medium',
          duration: 'Fotografías en Escena',
          cta_label: 'Ver Galería',
        },
      ],
    };
    await updateStory(mediaStory.id, 'Media', mediaContent);
  }

  // 6. CONTACTO
  const contactStory = await getStoryBySlug('contact');
  if (contactStory) {
    console.log('Actualizando Sección Contacto...');
    const contactContent = {
      component: 'contact_page',
      title: 'Contacto & Representación',
      subtitle: 'Para propuestas de recitales de piano, conciertos con orquesta, colaboraciones artísticas y prensa.',
      quote: '«El piano no es únicamente un instrumento: es una orquesta capaz de respirar con el público.»',
      management_email: 'info@example.com',
      press_email: 'press@example.com',
      page_theme: 'editorial',
      show_header: true,
      show_footer: true,
    };
    await updateStory(contactStory.id, 'Contact', contactContent);
  }

  console.log('\n🎉 ¡Estructura de Belén Castillo actualizada con éxito!');
}

main();
