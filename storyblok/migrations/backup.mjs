import fs from 'node:fs';
import path from 'node:path';
import { get, ROOT } from './sb.mjs';
const out = path.join(ROOT, process.argv[2] || 'storyblok-backup');
fs.mkdirSync(path.join(out, 'stories'), { recursive: true });
// Los tokens del espacio no se guardan nunca en el backup
const space = await get('');
for (const k of Object.keys(space.space || {})) if (/token|key|secret/i.test(k) && !/traffic/i.test(k)) space.space[k] = '[REDACTED]';
fs.writeFileSync(path.join(out, 'space.json'), JSON.stringify(space, null, 1));
fs.writeFileSync(path.join(out, 'components.json'), JSON.stringify(await get('/components'), null, 1));
const list = await get('/stories?per_page=100');
fs.writeFileSync(path.join(out, 'stories-list.json'), JSON.stringify(list, null, 1));
for (const s of list.stories) {
  if (s.is_folder) continue;
  const full = await get(`/stories/${s.id}`);
  fs.writeFileSync(path.join(out, 'stories', `${s.id}-${s.slug}.json`), JSON.stringify(full, null, 1));
  console.log(s.full_slug, 'published:', s.published, 'unpublished_changes:', s.unpublished_changes);
}
