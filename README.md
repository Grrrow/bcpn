# Astro + Storyblok Editorial Scaffolding

Plantilla starter y scaffolding de arquitectura empresarial para sitios editoriales, portafolios culturales y webs de artistas basadas en **Astro** y **Storyblok CMS**.

Incluye:
- **46 Componentes modulares** con esquemas JSON, componentes Astro y documentación.
- **Sincronización bidireccional Git <-> Storyblok**: subida y descarga de esquemas con un solo comando.
- **Multi-idioma nativo (ES / EN)** con detección de ruta, traducción de campos y hreflang SEO.
- **Storyblok Visual Editor en tiempo real** configurado con HTTPS local y cabeceras CORS.
- **CLI de creación de bloques**: genera esquemas, Astro components, docs y los auto-registra alfabéticamente.
- **Validador de esquemas e integridad**: audita campos, tipos, traducciones obligatorias y sincronización.
- **7 AI Agent Skills** en `.agents/skills/` para asistir en el desarrollo y mantenimiento del proyecto.

---

## 📁 Estructura del Proyecto

```text
├── .agents/skills/             # 7 skills de IA para desarrollo con Astro y Storyblok
├── docs/                       # Guías de rendimiento, optimización de imágenes y SEO
├── public/                     # Assets públicos estáticos (robots.txt, favicon)
├── scripts/                    # Scripts de automatización y gestión de Storyblok
│   ├── storyblok-push-components.ts     # Sube esquemas locales a Storyblok
│   ├── storyblok-pull-components.ts     # Descarga esquemas desde Storyblok
│   ├── storyblok-validate-components.ts # Valida integridad de esquemas y componentes
│   ├── storyblok-create-block.ts        # CLI para crear nuevos bloques
│   ├── storyblok-create-pages.ts        # Inicializa las historias/páginas maestras
│   └── storyblok-fill-dummy-content.ts  # Siembra contenido inicial editorial
├── src/
│   ├── components/
│   │   ├── global/             # Header, Footer, LanguageSwitcher, SplashScreen
│   │   ├── media/              # StoryblokImage (optimización de CDN responsive)
│   │   ├── seo/                # SeoHead, Breadcrumbs, JsonLd estructurado
│   │   └── storyblok/          # 46 Componentes Astro que renderizan bloques Storyblok
│   ├── i18n/                   # Configuración y utilidades de localización
│   ├── layouts/                # BaseLayout con fuentes, meta y Storyblok Bridge
│   ├── pages/
│   │   └── [...slug].astro     # Enrutador dinámico que atiende cualquier historia
│   ├── storyblok/
│   │   └── components.ts       # Mapeo oficial de componentes Astro <-> Storyblok
│   ├── styles/                 # global.css y estilos editoriales base
│   └── utils/                  # SEO, CDN de imágenes, gestión de eventos y URLs
├── storyblok/components/
│   ├── docs/                   # 46 Documentos de referencia de cada componente
│   ├── presets/                # Directorio de presets reutilizables
│   └── schemas/                # 46 Esquemas JSON canónicos de Storyblok
├── astro.config.mjs            # Integración de @storyblok/astro, sitemap y Vite SSL
├── package.json                # Scripts y dependencias
└── tsconfig.json               # Configuración TypeScript
```

---

## 🚀 Inicio Rápido (Quickstart)

### 1. Clonar o copiar el scaffolding
Copia esta carpeta con el nombre de tu nuevo proyecto:
```bash
cp -R scaffolding mi-nuevo-proyecto
cd mi-nuevo-proyecto
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
Crea tu archivo `.env` a partir de `.env.example`:
```bash
cp .env.example .env
```

Edita `.env` con las claves de tu nuevo espacio de Storyblok:
```env
# Token público para leer contenido (Storyblok Space -> Settings -> Access Tokens)
STORYBLOK_TOKEN=tu_delivery_preview_token

# ID numérico de tu espacio (Storyblok Space -> Settings -> General -> Space ID)
STORYBLOK_SPACE_ID=123456

# Token personal de gestión (Tu perfil en Storyblok -> Personal access tokens)
STORYBLOK_MANAGEMENT_TOKEN=tu_management_token

# URL canónica de producción
PUBLIC_SITE_URL=https://mi-nuevo-proyecto.com
```

---

## 🔄 Flujo de Sincronización con Storyblok

### Paso 1: Subir toda la arquitectura a Storyblok
Ejecuta el push para crear automáticamente los **46 componentes** con sus esquemas, campos traducibles, posiciones y tipos en tu nuevo espacio de Storyblok:
```bash
npm run storyblok:push
```

### Paso 2: Crear las páginas maestras del sitio
Inicializa las historias fundamentales (`home`, `biography`, `works`, `agenda`, `media`, `news`, `contact`, `settings/global-config`):
```bash
npm run storyblok:create-pages
```

### Paso 3: Sembrar contenido editorial de prueba (Opcional)
Puebla las páginas maestras con contenido inicial para ver la web funcionando de inmediato:
```bash
npm run storyblok:seed
```

### Paso 4: Iniciar el servidor local
```bash
npm run dev
```
El servidor arrancará en `https://localhost:4321` con certificado SSL local generado automáticamente.

---

## 🖥️ Configuración del Visual Editor en Storyblok

En el panel de Storyblok de tu nuevo espacio:
1. Ve a **Settings -> Visual Editor**.
2. Configura la **Location (Default Environment)** como:
   ```text
   https://localhost:4321/
   ```
3. En **Languages**, configura:
   - Idioma por defecto: `Español (es)`
   - Idiomas adicionales: `English (en)`
4. ¡Listo! Al abrir cualquier historia verás la previsualización interactiva con actualización en vivo.

---

## 🛠️ Comandos Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo en HTTPS (`https://localhost:4321`) |
| `npm run build` | Compila el sitio estático optimizado para producción |
| `npm run preview` | Previsualiza la build de producción localmente |
| `npm run storyblok:validate` | Audita que todos los esquemas JSON, componentes Astro y docs estén sincronizados y cumplan las reglas |
| `npm run storyblok:push` | Sube y actualiza todos los esquemas locales a Storyblok vía Management API |
| `npm run storyblok:pull` | Descarga los esquemas desde Storyblok al código local |
| `npm run storyblok:create-block <nombre>` | Genera interactivamente un nuevo bloque (schema, astro, doc y registro) |
| `npm run storyblok:create-pages` | Crea la jerarquía de historias maestras en Storyblok |
| `npm run storyblok:seed` | Rellena contenido editorial inicial de prueba en las historias |

---

## 🧩 Cómo crear un nuevo componente

Para añadir un nuevo componente sin romper la arquitectura:
```bash
npm run storyblok:create-block testimonials_section
```
Esto creará automáticamente:
1. `storyblok/components/schemas/testimonials_section.json`
2. `src/components/storyblok/TestimonialsSection.astro`
3. `storyblok/components/docs/testimonials_section.md`
4. Registrará el componente en `src/storyblok/components.ts` de forma alfabética.

Luego puedes validar con:
```bash
npm run storyblok:validate
```
Y subirlo a Storyblok con:
```bash
npm run storyblok:push
```

---

## 🤖 Agentes IA y Reglas del Proyecto

En el directorio `.agents/skills/` se encuentran 7 guías operativas que los agentes de IA (como Antigravity, Claude o Copilot) deben seguir:
- **`storyblok-schema-validator`**: Reglas de nombres en snake_case, campos `translatable: true` en textos, etc.
- **`astro-storyblok-renderer`**: Patrones de renderizado con `storyblokEditable()`.
- **`storyblok-image-optimization-guardian`**: Uso del servicio CDN de Storyblok con `srcset` y WebP/AVIF.
- **`astro-performance-guardian`**: Optimización de Core Web Vitals (LCP, CLS, FID) y SEO.
- **`storyblok-block-generator`**: Metodología para crear nuevos bloques.
- **`storyblok-component-mapper`**: Registro en el mapa de componentes.
- **`storyblok-global-config-architect`**: Gestión de cabeceras, pies de página y configuración global.

