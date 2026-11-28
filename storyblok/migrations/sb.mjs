// Cliente mínimo de la Management API de Storyblok (región EU).
// Lee STORYBLOK_MANAGEMENT_TOKEN y STORYBLOK_SPACE_ID del .env. Nunca imprime el token.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const env = Object.fromEntries(
  fs.readFileSync(path.join(root, '.env'), 'utf8').split('\n')
    .map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)).filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^['"]|['"]$/g, '')])
);
export const SPACE = String(env.STORYBLOK_SPACE_ID).replace(/^#/, '').trim();
const TOKEN = env.STORYBLOK_MANAGEMENT_TOKEN.trim();
const BASE = `https://mapi.storyblok.com/v1/spaces/${SPACE}`;
export const ROOT = root;

export async function api(method, p, body) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(BASE + p, {
      method,
      headers: { Authorization: TOKEN, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429) { await new Promise((r) => setTimeout(r, 1000 * (attempt + 1))); continue; }
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${p} -> ${res.status}: ${text.slice(0, 800)}`);
    return text ? JSON.parse(text) : {};
  }
  throw new Error('Rate limited');
}
export const get = (p) => api('GET', p);
export const put = (p, b) => api('PUT', p, b);
export const post = (p, b) => api('POST', p, b);
