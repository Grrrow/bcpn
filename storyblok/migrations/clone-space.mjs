#!/usr/bin/env node
/**
 * Clona un espacio de Storyblok a otra cuenta con la Management API (región EU).
 *
 * Origen (solo lectura):  STORYBLOK_MANAGEMENT_TOKEN_OLD + STORYBLOK_SPACE_ID
 * Destino:                STORYBLOK_MANAGEMENT_TOKEN     (cuenta nueva; se crea un espacio nuevo)
 *
 * Copia: ajustes (idiomas, dominio de preview, entornos), grupos de componentes, componentes
 * (esquemas, iconos, colores, whitelists), presets, datasources (entradas y dimensiones),
 * carpetas de assets, assets (archivo + alt, título, copyright, punto focal, traducciones),
 * carpetas e historias (jerarquía, slugs, orden, contenido borrador con traducciones de campo).
 * Reescribe URLs e IDs de assets y los UUID de enlaces internos al espacio nuevo.
 *
 * NUNCA publica nada en el destino ni escribe en el origen. Nunca imprime tokens.
 * Al terminar añade al .env STORYBLOK_SPACE_ID_NEW y STORYBLOK_TOKEN_NEW (token de preview
 * del espacio nuevo) y guarda un informe en storyblok-clone-report.json (sin secretos).
 *
 * Uso: node storyblok/migrations/clone-space.mjs [--name "Nombre"] [--dry-run]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const ENV_PATH = path.join(ROOT, '.env');
const readEnv = () => Object.fromEntries(
  fs.readFileSync(ENV_PATH, 'utf8').split('\n')
    .map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)).filter(Boolean)
    .map((m) => [m[1], m[2].trim().replace(/^['"]|['"]$/g, '')]),
);
const env = readEnv();
const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const nameArg = args.includes('--name') ? args[args.indexOf('--name') + 1] : null;

const OLD_TOKEN = env.STORYBLOK_MANAGEMENT_TOKEN_OLD;
const NEW_TOKEN = env.STORYBLOK_MANAGEMENT_TOKEN;
const OLD_SPACE = String(env.STORYBLOK_SPACE_ID || '').replace(/^#/, '').trim();
if (!OLD_TOKEN || !NEW_TOKEN || !OLD_SPACE) {
  console.error('Faltan variables: STORYBLOK_MANAGEMENT_TOKEN_OLD, STORYBLOK_MANAGEMENT_TOKEN y STORYBLOK_SPACE_ID');
  process.exit(1);
}
const API = 'https://mapi.storyblok.com/v1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(token, method, p, body) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const res = await fetch(API + p, {
      method,
      headers: { Authorization: token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429) { await sleep(700 * (attempt + 1)); continue; }
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${p} -> ${res.status}: ${text.slice(0, 400)}`);
    return text ? JSON.parse(text) : {};
  }
  throw new Error(`${method} ${p}: rate limit`);
}
const oldApi = {
  get: (p) => call(OLD_TOKEN, 'GET', `/spaces/${OLD_SPACE}${p}`),
};
let NEW_SPACE = null;
const newApi = {
  get: (p) => call(NEW_TOKEN, 'GET', `/spaces/${NEW_SPACE}${p}`),
  post: (p, b) => (DRY ? Promise.resolve({}) : call(NEW_TOKEN, 'POST', `/spaces/${NEW_SPACE}${p}`, b)),
  put: (p, b) => (DRY ? Promise.resolve({}) : call(NEW_TOKEN, 'PUT', `/spaces/${NEW_SPACE}${p}`, b)),
};

async function all(api, p, key) {
  const out = [];
  for (let page = 1; ; page++) {
    const sep = p.includes('?') ? '&' : '?';
    const d = await api.get(`${p}${sep}per_page=100&page=${page}`);
    const items = d[key] || [];
    out.push(...items);
    if (items.length < 100) break;
  }
  return out;
}

const report = { createdAt: new Date().toISOString(), old: {}, new: {}, warnings: [] };
const log = (...a) => console.log(...a);

// ------------------------------------------------------------------ 1. Espacio
const oldSpace = (await oldApi.get('')).space;
report.old = { id: oldSpace.id, name: oldSpace.name, region: oldSpace.region };
const spaceBody = {
  name: nameArg || oldSpace.name,
  domain: oldSpace.domain,
};
log('Origen:', oldSpace.name, `(${oldSpace.id}, ${oldSpace.region || 'eu'})`);
if (DRY) { NEW_SPACE = 'DRY'; } else {
  const created = await call(NEW_TOKEN, 'POST', '/spaces/', { space: spaceBody });
  NEW_SPACE = created.space.id;
}
log('Espacio nuevo:', NEW_SPACE);
// Idiomas, dominio de preview y entornos (URLs del Visual Editor)
await newApi.put('', {
  space: {
    ...spaceBody,
    default_lang_name: oldSpace.default_lang_name,
    languages: (oldSpace.languages || []).map((l) => ({ code: l.code, name: l.name })),
    environments: (oldSpace.environments || []).map((e) => ({ name: e.name, location: e.location })),
  },
});

// ------------------------------------------------------------------ 2. Grupos de componentes
const groupMap = {};
for (const g of (await oldApi.get('/component_groups')).component_groups || []) {
  const r = await newApi.post('/component_groups', { component_group: { name: g.name } });
  groupMap[g.uuid] = r.component_group?.uuid;
}

// ------------------------------------------------------------------ 3. Componentes
const oldComponents = (await oldApi.get('/components')).components || [];
const remapGroups = (schema) => JSON.parse(JSON.stringify(schema || {}), (k, v) =>
  k === 'component_group_whitelist' && Array.isArray(v) ? v.map((u) => groupMap[u] || u) : v);
const compMap = {};
for (const c of oldComponents) {
  const body = {
    component: {
      name: c.name, display_name: c.display_name, schema: remapGroups(c.schema),
      is_root: c.is_root, is_nestable: c.is_nestable, preview_field: c.preview_field,
      preview_tmpl: c.preview_tmpl, image: c.image, icon: c.icon, color: c.color,
      description: c.description,
      component_group_uuid: c.component_group_uuid ? groupMap[c.component_group_uuid] : null,
    },
  };
  // Los componentes por defecto de un espacio nuevo (p. ej. "page") ya existen: se actualizan
  const existing = DRY ? null : ((await newApi.get('/components')).components || []).find((x) => x.name === c.name);
  const r = existing ? await newApi.put(`/components/${existing.id}`, body) : await newApi.post('/components', body);
  compMap[c.id] = (r.component || existing || {}).id;
}
// Componentes de ejemplo que trae un espacio nuevo (grid, feature, teaser…) y que el origen no tiene
if (!DRY) {
  const names = new Set(oldComponents.map((c) => c.name));
  for (const c of (await newApi.get('/components')).components || []) {
    if (!names.has(c.name)) await call(NEW_TOKEN, 'DELETE', `/spaces/${NEW_SPACE}/components/${c.id}`);
  }
}
log('Componentes:', oldComponents.length);

// ------------------------------------------------------------------ 3b. Presets
const oldPresets = (await oldApi.get('/presets')).presets || [];
for (const p of oldPresets) {
  await newApi.post('/presets', { preset: { name: p.name, component_id: compMap[p.component_id], preset: p.preset, image: p.image, description: p.description } });
}

// ------------------------------------------------------------------ 4. Datasources
const oldDatasources = await all(oldApi, '/datasources', 'datasources');
let entriesCopied = 0;
for (const ds of oldDatasources) {
  const r = await newApi.post('/datasources', { datasource: { name: ds.name, slug: ds.slug } });
  const newDsId = r.datasource?.id;
  const dimMap = {};
  for (const dim of ds.dimensions || []) {
    const rr = await newApi.put(`/datasources/${newDsId}`, { datasource: { name: ds.name, slug: ds.slug, dimensions_attributes: [{ name: dim.name, entry_value: dim.entry_value }] } });
    const nd = (rr.datasource?.dimensions || []).find((x) => x.entry_value === dim.entry_value);
    if (nd) dimMap[dim.id] = nd.id;
  }
  const entries = await all(oldApi, `/datasource_entries?datasource_id=${ds.id}`, 'datasource_entries');
  for (const e of entries) {
    const ne = await newApi.post('/datasource_entries', { datasource_entry: { name: e.name, value: e.value, datasource_id: newDsId } });
    entriesCopied++;
    for (const dim of ds.dimensions || []) {
      const dv = await oldApi.get(`/datasource_entries?datasource_id=${ds.id}&dimension=${dim.entry_value}`);
      const de = (dv.datasource_entries || []).find((x) => x.id === e.id);
      if (de?.dimension_value && ne.datasource_entry) {
        await newApi.put(`/datasource_entries/${ne.datasource_entry.id}`, { datasource_entry: { name: e.name, value: e.value, dimension_id: dimMap[dim.id], dimension_value: de.dimension_value } });
      }
    }
  }
}

// ------------------------------------------------------------------ 5. Carpetas de assets y assets
const oldFolders = (await oldApi.get('/asset_folders')).asset_folders || [];
const folderMap = {};
const pending = [...oldFolders];
while (pending.length) {
  const f = pending.shift();
  if (f.parent_id && !(f.parent_id in folderMap)) {
    if (!oldFolders.some((x) => x.id === f.parent_id)) { folderMap[f.parent_id] = null; } // padre inexistente: a la raíz
    pending.push(f); continue;
  }
  const r = await newApi.post('/asset_folders', { asset_folder: { name: f.name, parent_id: f.parent_id ? folderMap[f.parent_id] : null } });
  folderMap[f.id] = r.asset_folder?.id ?? (DRY ? `dry-${f.id}` : null);
}
const oldAssets = await all(oldApi, '/assets', 'assets');
const assetIdMap = {};
const assetUrlMap = {};
for (const a of oldAssets) {
  const url = a.filename;
  const file = path.basename(new URL(url).pathname);
  if (DRY) { assetIdMap[a.id] = 0; continue; }
  const bin = Buffer.from(await (await fetch(url)).arrayBuffer());
  const dims = url.match(/\/(\d+x\d+)\//)?.[1];
  const signed = await newApi.post('/assets/', {
    filename: file, size: dims || '', asset_folder_id: a.asset_folder_id ? folderMap[a.asset_folder_id] : null,
  });
  const form = new FormData();
  for (const [k, v] of Object.entries(signed.fields)) form.append(k, v);
  form.append('file', new Blob([bin], { type: a.content_type || 'image/jpeg' }), file);
  const up = await fetch(signed.post_url, { method: 'POST', body: form });
  if (!up.ok && up.status !== 204) throw new Error(`Subida de ${file}: ${up.status}`);
  await newApi.get(`/assets/${signed.id}/finish_upload`);
  await newApi.put(`/assets/${signed.id}`, {
    asset: {
      alt: a.alt, title: a.title, copyright: a.copyright, source: a.source, focus: a.focus,
      is_private: a.is_private, meta_data: a.meta_data,
      asset_folder_id: a.asset_folder_id ? folderMap[a.asset_folder_id] : null,
    },
  });
  const fresh = (await newApi.get(`/assets/${signed.id}`));
  assetIdMap[a.id] = signed.id;
  assetUrlMap[url.replace(/^https?:/, '')] = (fresh.filename || signed.pretty_url || '').replace(/^https?:/, '');
  log('  asset', file);
}
log('Assets:', oldAssets.length);

// ------------------------------------------------------------------ 6. Historias y carpetas (solo borrador)
const oldStories = await all(oldApi, '/stories', 'stories');
const byId = Object.fromEntries(oldStories.map((s) => [s.id, s]));
const depth = (s) => (s.parent_id && byId[s.parent_id] ? 1 + depth(byId[s.parent_id]) : 0);
const ordered = [...oldStories].sort((a, b) => depth(a) - depth(b) || (a.position ?? 0) - (b.position ?? 0));
const storyIdMap = {};
const uuidMap = {};
const rewriteAssets = (content) => {
  let txt = JSON.stringify(content);
  for (const [o, n] of Object.entries(assetUrlMap)) if (n) txt = txt.split(o).join(n);
  return JSON.parse(txt, (k, v) => {
    if (v && typeof v === 'object' && v.fieldtype === 'asset' && v.id && assetIdMap[v.id]) return { ...v, id: assetIdMap[v.id] };
    if (v && typeof v === 'object' && v.fieldtype === 'multiasset') return v;
    return v;
  });
};
const created = [];
for (const s of ordered) {
  const full = (await oldApi.get(`/stories/${s.id}`)).story;
  const body = {
    story: {
      name: full.name, slug: full.slug, is_folder: full.is_folder, is_startpage: full.is_startpage,
      parent_id: full.parent_id ? storyIdMap[full.parent_id] : 0, position: full.position,
      disable_fe_editor: full.disable_fe_editor, path: full.path, default_root: full.default_root,
      content: full.is_folder ? undefined : rewriteAssets(full.content),
      tag_list: full.tag_list,
    },
  };
  // Un espacio nuevo trae una historia "home" de ejemplo: se reutiliza en lugar de duplicarla
  const existing = DRY ? null : ((await newApi.get(`/stories?with_slug=${encodeURIComponent(full.full_slug)}`)).stories || [])[0];
  const r = existing
    ? await newApi.put(`/stories/${existing.id}`, { ...body, force_update: '1' }) // sin "publish"
    : await newApi.post('/stories/', body); // sin "publish": queda como borrador
  storyIdMap[full.id] = r.story?.id;
  uuidMap[full.uuid] = r.story?.uuid;
  if (!full.is_folder) created.push(r.story?.id);
  log('  historia', full.full_slug);
}
// Segunda pasada: enlaces internos (multilink con linktype "story") al UUID nuevo
for (const id of created) {
  if (DRY || !id) continue;
  const st = (await newApi.get(`/stories/${id}`)).story;
  let changed = false;
  const content = JSON.parse(JSON.stringify(st.content), (k, v) => {
    if (v && typeof v === 'object' && v.linktype === 'story' && v.id && uuidMap[v.id]) { changed = true; return { ...v, id: uuidMap[v.id] }; }
    return v;
  });
  if (changed) await newApi.put(`/stories/${id}`, { story: { content }, force_update: '1' });
}
log('Historias y carpetas:', oldStories.length);

// ------------------------------------------------------------------ 7. Token de preview del espacio nuevo
if (!DRY) {
  // Con token personal no se pueden crear API keys: el espacio nuevo ya trae su token de preview
  const token = (await newApi.get('')).space?.first_token;
  let envTxt = fs.readFileSync(ENV_PATH, 'utf8');
  const setVar = (k, v) => {
    envTxt = new RegExp(`^${k}=.*$`, 'm').test(envTxt) ? envTxt.replace(new RegExp(`^${k}=.*$`, 'm'), `${k}=${v}`) : `${envTxt.trimEnd()}\n${k}=${v}\n`;
  };
  setVar('STORYBLOK_SPACE_ID_NEW', NEW_SPACE);
  if (token) setVar('STORYBLOK_TOKEN_NEW', token); else report.warnings.push('No se pudo leer el token de preview creado');
  fs.writeFileSync(ENV_PATH, envTxt);
}

// ------------------------------------------------------------------ 8. Recuentos
const count = async (api, p, key) => (await all(api, p, key)).length;
report.counts = {
  components: [oldComponents.length, DRY ? 0 : (await newApi.get('/components')).components.length],
  presets: [oldPresets.length, DRY ? 0 : ((await newApi.get('/presets')).presets || []).length],
  datasources: [oldDatasources.length, DRY ? 0 : await count(newApi, '/datasources', 'datasources')],
  datasource_entries: [entriesCopied, entriesCopied],
  asset_folders: [oldFolders.length, DRY ? 0 : ((await newApi.get('/asset_folders')).asset_folders || []).length],
  assets: [oldAssets.length, DRY ? 0 : await count(newApi, '/assets', 'assets')],
  stories: [oldStories.length, DRY ? 0 : await count(newApi, '/stories', 'stories')],
};
report.new = { id: NEW_SPACE, name: spaceBody.name };
fs.writeFileSync(path.join(ROOT, 'storyblok-clone-report.json'), JSON.stringify(report, null, 2));
log('Recuentos [origen, destino]:', JSON.stringify(report.counts));
