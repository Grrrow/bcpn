# Media Page (`media_page`)

## Descripción
Página principal para albergar galerías multimedia (fotos oficiales, grabaciones en vídeo y álbumes de audio).

## Campos
- `title`: Título principal de la sección de medios (texto, traducible).
- `intro`: Texto de introducción editorial (textarea, traducible).
- `featured_video`: Bloque de vídeo destacado de apertura (bloks).
- `items`: Lista de elementos multimedia (`media_card`) organizables en cuadrícula o carrusel.
- `page_theme`: Tema visual (`editorial`, `dark`, `minimal`).
- `show_header` / `show_footer`: Indicadores booleanos para la interfaz global.

## Uso en Astro
Se renderiza a través de `src/components/storyblok/MediaPage.astro`.

