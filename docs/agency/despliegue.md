# Despliegue: GitHub + Vercel + Storyblok

Patrón común para todas las webs de artistas. Lo aplica y mantiene el agente `devops`.

## Repositorio

- Organización de GitHub **`grrrow`**, repos **públicos**.
- Un repo por artista con **nombre en clave** no reconocible (p. ej. `phlf` para Pedro Halffter). La correspondencia nombre ↔ clave solo se guarda en `estado.md` del cliente, nunca en el repo.
- Ramas:
  - `main`: producción (la web pública).
  - `preview`: rama fija de previsualización, conectada al Visual Editor de Storyblok.
  - `feat/<tema>` o `fix/<tema>`: trabajo puntual; se fusiona en `preview` y, tras QA y aprobación, `preview` → `main`.

### Qué nunca va al repo (es público)

- `.env`, `.env.*` (salvo `.env.example` sin valores reales), tokens, claves, certificados.
- `docs/clients/`, `docs/sales/` y cualquier research, cuestionario, contacto o dato personal del artista.
- Copias de seguridad (`*.tgz`), `dist/`, `node_modules/`, `.astro/`, `.vercel/`.

Antes del primer push y de cada push a una rama nueva, `devops` revisa `.gitignore`, ejecuta un escaneo de secretos sobre el árbol y el historial (`gitleaks detect` o equivalente) y busca a mano nombres reales de artistas en rutas y textos que no deban ser públicos.

## Vercel

- Plan **Hobby** (decisión de Borja: de momento se trata como web personal). Un proyecto de Vercel por repo, con el mismo nombre en clave.
- **Producción (`main`)**:
  - Build estática (`output: 'static'`), solo contenido **publicado** de Storyblok (`version: 'published'`) con el token *public*.
  - Variables de entorno de *Production*: `STORYBLOK_TOKEN` (public), `PUBLIC_SITE_URL` (dominio final o `*.vercel.app` hasta tenerlo), `PUBLIC_IS_PREVIEW=false`.
  - Rebuild automático: webhook de Storyblok "Story published / unpublished" → **Deploy Hook** de Vercel de la rama `main`. Así, **lo que se publica en Storyblok sale en la web**, sin pasar por Git.
- **Preview (`preview`)**:
  - Renderizado bajo demanda (SSR con el adaptador `@astrojs/vercel`) para leer el contenido **borrador** en cada petición: `version: 'draft'` con el token *preview*.
  - Variables de entorno de *Preview* asignadas solo a la rama `preview`: `STORYBLOK_TOKEN` (preview), `PUBLIC_IS_PREVIEW=true`, `PUBLIC_SITE_URL` con la URL de preview.
  - Dominio fijo de la rama (p. ej. `<clave>-preview.vercel.app` o `<clave>-git-preview-grrrow.vercel.app`), que se configura como **URL del Visual Editor** en Storyblok (Settings > Visual Editor) con el Storyblok Bridge activo.
  - **Nunca indexable**: `<meta name="robots" content="noindex, nofollow">`, cabecera `X-Robots-Tag: noindex` y `robots.txt` con `Disallow: /`. El sitemap no se genera o no se enlaza.
- Las ramas `feat/*` y `fix/*` usan los despliegues de preview automáticos de Vercel con la misma configuración que `preview`.

## Cambios necesarios en el código (pendiente de aplicar)

El scaffolding hoy genera todo estático y decide `draft`/`published` solo con `?_storyblok` o `DEV`. Para este patrón hay que:
1. Añadir `@astrojs/vercel` y elegir `output` según `PUBLIC_IS_PREVIEW` (servidor en preview, estático en producción).
2. Usar `version: 'draft'` solo cuando `PUBLIC_IS_PREVIEW=true` (también en `getStaticPaths` y en `cdn/links`, que hoy piden `draft` siempre).
3. Emitir `noindex` y `X-Robots-Tag` y un `robots.txt` de bloqueo en preview.
4. Mantener el Storyblok Bridge solo en preview.

`devops` propone este cambio en una rama, `qa-auditor` lo verifica y Borja lo aprueba.

## Aprobaciones

- **Código**: `preview` → `main` solo con QA APTO (100 en Lighthouse) y aprobación de Borja.
- **Contenido**: se publica al pulsar "Publicar" en Storyblok; no requiere despliegue manual.
- **Dominio**: último paso. Lo compra y gestiona Borja; `devops` prepara las instrucciones de DNS y la configuración en Vercel (dominio principal, redirección `www` ↔ raíz, HTTPS) cuando llegue el momento.


## Aplicado: Belén Castillo (bcpn), 2026-11-29

Primer proyecto con el patrón completo. El código queda como referencia para el scaffolding.

- **Producción (`main`)**: build estática. Mientras no haya dominio, sirve el borrador con `noindex` (`STORYBLOK_DRAFT=true`, `SITE_NOINDEX=true`). Al lanzar, quitar esas dos variables para que sirva solo lo publicado.
- **Preview (`preview`)**:
  - Variable `PREVIEW_SSR=true`, solo en Preview y solo en la rama `preview`.
  - Con ella, `astro.config.mjs` usa `output: 'server'`, el adaptador `@astrojs/vercel`, `livePreview` y el Storyblok Bridge. Así cada petición lee el borrador y el editor visual edita en vivo, sin rebuild.
  - En modo SSR la caché de historias se desactiva, y las secciones desactivadas (noticias) se resuelven con un 404 en tiempo de petición.
- **Visual Editor**, en el espacio de Storyblok:
  - Ubicación por defecto: el alias estable de la rama, `https://<proyecto>-git-preview-<equipo>.vercel.app/`.
  - Entorno extra "Local (astro dev)": `https://localhost:4323/`.
  - Ruta real de `global-config`: `/`, para que en el editor se vea la home.
- **Deploy Hooks de Vercel**:
  - `storyblok-main` (rama `main`) y `storyblok-preview` (rama `preview`).
  - Sus URL son secretas: se guardan solo en `.env` como `VERCEL_DEPLOY_HOOK_MAIN` / `_PREVIEW` y en el webhook de Storyblok.
- **Webhook de Storyblok** "Vercel · rebuild main":
  - Lleva al hook de `main` los eventos `story.published`, `unpublished`, `deleted` y `moved`, `asset.created`, `replaced`, `deleted` y `restored`, y `datasource.entries_updated`.
  - El plan gratuito lo ha permitido.
  - La preview no necesita webhook porque es SSR. Su hook queda para forzar un redespliegue a mano.
- **Límites**:
  - Vercel Hobby permite unos 100 despliegues al día. Solo dispara el hook de `main` lo que se publica (no cada guardado), así que no hay riesgo.
  - En Storyblok no existe un evento de "guardar borrador".
- **Protección de despliegues de Vercel**: por defecto, las previews piden iniciar sesión en Vercel, y entonces el iframe del editor visual no carga para el artista. En bcpn, Borja aprobó el 2026-11-29 desactivar *Vercel Authentication* con `vercel project protection disable bcpn --sso`. El resto de protecciones (forks de Git, bypass de automatización) siguen igual. Las previews quedan públicas para quien tenga la URL, pero siempre con `noindex` (X-Robots-Tag, meta y robots.txt con Disallow).
