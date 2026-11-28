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
  console.error("Missing STORYBLOK_SPACE_ID or STORYBLOK_MANAGEMENT_TOKEN in .env");
  process.exit(1);
}

const Storyblok = new StoryblokClient({
  oauthToken: MANAGEMENT_TOKEN,
});

async function getStoryBySlug(slug: string) {
  try {
    const response = await Storyblok.get(`spaces/${SPACE_ID}/stories`, {
      with_slug: slug
    });
    return response.data.stories[0];
  } catch (error) {
    console.error(`Error finding story ${slug}:`, error);
    return null;
  }
}

async function updateStoryContent(storyId: number, content: any) {
  try {
    await Storyblok.put(`spaces/${SPACE_ID}/stories/${storyId}`, {
      story: {
        content
      }
    });
    console.log(`✅ Story updated (ID: ${storyId})`);
  } catch (error: any) {
    console.error(`❌ Error updating story ID ${storyId}:`, error.response?.data || error.message);
  }
}

async function main() {
  console.log('Populating initial sample content...');

  // --- 1. BIOGRAPHY ---
  const bioStory = await getStoryBySlug('biography');
  if (bioStory) {
    console.log('Seeding Biography...');
    const bioContent = {
      ...bioStory.content,
      component: 'biography_page',
      body: [
        {
          component: "biography_hero_section",
          title: "Artistry in Movement",
          intro: "An internationally acclaimed artist recognized for visionary depth and compelling artistic interpretations.",
          image_treatment: "black_white",
          image_position: "right",
          heading_level: "h1",
          is_lcp: true
        },
        {
          component: "editorial_text_section",
          title: "Artistic Vision & Heritage",
          text: {
            "type": "doc",
            "content": [
              {
                "type": "paragraph",
                "content": [
                  {
                    "text": "Forging an extensive international career collaborating with leading ensembles and cultural institutions worldwide, exploring the subtle dialogues between timeless heritage and contemporary sensibility.",
                    "type": "text"
                  }
                ]
              }
            ]
          },
          text_width: "medium",
          alignment: "left"
        },
        {
          component: "career_highlights_section",
          title: "Selected Milestones",
          items: [
            {
              component: "career_highlight_item",
              date_label: "Recent Season",
              role_label: "Guest Artist / Director",
              description: "International Symphony & Opera Gala"
            },
            {
              component: "career_highlight_item",
              date_label: "Key Tenure",
              role_label: "Artistic Director & Principal Conductor",
              description: "National Philharmonic Orchestra"
            }
          ]
        }
      ]
    };
    await updateStoryContent(bioStory.id, bioContent);
  }

  // --- 2. WORKS ---
  const worksStory = await getStoryBySlug('works');
  if (worksStory) {
    console.log('Seeding Works Catalog...');
    const worksContent = {
      ...worksStory.content,
      component: 'works_catalog_page',
      catalog: [
        {
          component: "works_catalog_group",
          title: "Major Productions & Compositions",
          items: [
            {
              component: "work_catalog_item",
              title: "Opus I — Symphony in Motion",
              year: "2024",
              instrumentation: "Full Orchestra",
              duration: "45'"
            },
            {
              component: "work_catalog_item",
              title: "Concerto for Soloists & Strings",
              year: "2022",
              instrumentation: "Chamber Ensemble",
              duration: "28'"
            }
          ]
        }
      ]
    };
    await updateStoryContent(worksStory.id, worksContent);
  }

  // --- 3. AGENDA ---
  const agendaStory = await getStoryBySlug('agenda');
  if (agendaStory) {
    console.log('Seeding Agenda...');
    const agendaContent = {
      ...agendaStory.content,
      component: 'agenda_page',
      title: "Concerts & Appearances",
      intro: "Curated schedule of upcoming engagements, premieres and appearances internationally.",
      events_section: [
        {
          component: "agenda_events_section",
          layout_variant: "full_agenda_list"
        }
      ]
    };
    await updateStoryContent(agendaStory.id, agendaContent);
  }

  console.log('✅ Sample content seeding completed.');
}

main();
