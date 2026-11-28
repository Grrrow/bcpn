import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import StoryblokClient from 'storyblok-js-client';
import readline from 'readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const schemasDir = path.join(rootDir, 'storyblok/components/schemas');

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

const spaceId = process.env.STORYBLOK_SPACE_ID?.replace(/^#/, '').trim();
const oauthToken = process.env.STORYBLOK_MANAGEMENT_TOKEN?.trim();

if (!spaceId || !oauthToken) {
  console.error('❌ Missing STORYBLOK_SPACE_ID or STORYBLOK_MANAGEMENT_TOKEN in .env');
  process.exit(1);
}

const Storyblok = new StoryblokClient({
  oauthToken: oauthToken,
});

async function run() {
  const rl = readline.createInterface({ input, output });
  const answer = await rl.question('⚠️ This will pull components from Storyblok and overwrite local schemas in storyblok/components/schemas. Continue? (y/N): ');
  rl.close();

  if (answer.toLowerCase() !== 'y') {
    console.log('Pull aborted.');
    process.exit(0);
  }

  fs.mkdirSync(schemasDir, { recursive: true });

  try {
    console.log(`Fetching components from Storyblok Space ${spaceId}...`);
    const response = await Storyblok.get(`spaces/${spaceId}/components`);
    const components = response.data?.components || (Array.isArray(response.data) ? response.data : []);

    if (!components.length) {
      console.log('⚠️ No components found in the Space.');
      return;
    }

    console.log(`Found ${components.length} components. Saving locally...`);

    for (const comp of components) {
      const fileName = `${comp.name}.json`;
      const filePath = path.join(schemasDir, fileName);

      // Clean up server-assigned metadata that shouldn't pollute source schema
      const schemaPayload = {
        component: {
          name: comp.name,
          display_name: comp.display_name,
          is_root: comp.is_root,
          is_nestable: comp.is_nestable,
          schema: comp.schema || {},
          image: comp.image,
          preview_field: comp.preview_field,
          preview_tmpl: comp.preview_tmpl,
          all_presets: comp.all_presets || [],
          preset_id: comp.preset_id,
          real_name: comp.real_name,
          component_group_uuid: comp.component_group_uuid,
        }
      };

      fs.writeFileSync(filePath, JSON.stringify(schemaPayload, null, 2) + '\n', 'utf-8');
      console.log(`  💾 Saved: ${fileName}`);
    }

    console.log(`\n✅ Successfully pulled and updated ${components.length} component schemas.`);
  } catch (error: any) {
    console.error('❌ Failed to pull components:', error.response?.data || error.message);
    process.exit(1);
  }
}

run();

