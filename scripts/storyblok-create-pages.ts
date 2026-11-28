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
  envContent.split('\n').forEach(line => {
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

async function createStory(name: string, slug: string, component: string, defaultContent: any, isStartpage = false) {
  try {
    const payload: any = {
      story: {
        name,
        slug,
        is_startpage: isStartpage,
        content: {
          component,
          ...defaultContent,
        },
      },
    };

    await Storyblok.post(`spaces/${SPACE_ID}/stories`, payload);
    console.log(`  ✅ Story created: ${name} (Slug: /${slug})`);
  } catch (error: any) {
    const errorMsg = error.response?.data ? JSON.stringify(error.response.data) : error.message;
    if (errorMsg.includes('already taken') || errorMsg.includes('has already been taken')) {
      console.log(`  ⚠️ Story already exists: ${name} (Slug: /${slug})`);
    } else {
      console.error(`  ❌ Error creating ${name}:`, errorMsg);
    }
  }
}

async function main() {
  console.log(`==========================================`);
  console.log(`🚀 Initializing Master Stories in Space ${SPACE_ID}...`);
  console.log(`==========================================\n`);

  // 1. Home Page
  await createStory(
    'Home',
    'home',
    'page',
    {
      title: 'Home',
      body: [
        {
          component: 'home_hero_section',
          title: 'Artistic Excellence',
          subtitle: 'Conductor & Composer',
          button_text: 'Explore Works',
          button_link: { cached_url: 'works' },
        },
      ],
    },
    true
  );

  // 2. Global Configuration
  await createStory(
    'Global Settings',
    'settings/global-config',
    'global_config',
    {
      default_locale: 'es',
      enable_indexing: true,
      enable_language_switcher: true,
      header: [
        {
          component: 'header_config',
          navigation: [],
        },
      ],
      footer: [
        {
          component: 'footer_config',
          copyright_text: '© All rights reserved.',
        },
      ],
    }
  );

  // 3. Biography
  await createStory('Biography', 'biography', 'biography_page', {
    page_theme: 'editorial',
    show_header: true,
    show_footer: true,
    body: [
      {
        component: 'biography_hero_section',
        title: 'A Life Dedicated to Art',
        image_treatment: 'black_white',
        image_position: 'right',
        heading_level: 'h1',
        is_lcp: true,
      },
    ],
  });

  // 4. Works Catalog
  await createStory('Works', 'works', 'works_catalog_page', {
    title: 'Works Catalog',
    page_theme: 'editorial',
    show_header: true,
    show_footer: true,
    catalog: [
      {
        component: 'works_catalog_group',
        title: 'Selected Works',
        items: [],
      },
    ],
  });

  // 5. Agenda
  await createStory('Agenda', 'agenda', 'agenda_page', {
    title: 'Agenda',
    intro: 'Curated calendar of upcoming concert engagements, performances and appearances.',
    page_theme: 'editorial',
    show_header: true,
    show_footer: true,
    events_section: [
      {
        component: 'agenda_events_section',
        layout_variant: 'full_agenda_list',
      },
    ],
  });

  // 6. Media
  await createStory('Media', 'media', 'media_page', {
    title: 'Media & Gallery',
    page_theme: 'editorial',
    show_header: true,
    show_footer: true,
    featured_video: [],
    items: [],
  });

  // 7. News
  await createStory('News', 'news', 'news_page', {
    title: 'News & Press',
    page_theme: 'editorial',
    show_header: true,
    show_footer: true,
    articles: [],
  });

  // 8. Contact
  await createStory('Contact', 'contact', 'contact_page', {
    title: 'Contact',
    page_theme: 'editorial',
    show_header: true,
    show_footer: true,
  });

  console.log('\n✅ Master stories initialization finished.');
}

main();
