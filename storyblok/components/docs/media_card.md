# Media Card (`media_card`)

## Descripción
Bloque versátil para representar elementos multimedia (fotografías de alta resolución, vídeos de YouTube/Vimeo o audios) dentro de galerías y páginas de medios.

## Campos
- `title`: Título o pie descriptivo del medio (texto, traducible).
- `media_type`: Tipo de elemento (`image`, `video`, `audio`).
- `image`: Archivo de imagen o miniatura (asset).
- `embed_url`: URL de inserción o enlace de YouTube/Vimeo (texto).
- `caption`: Leyenda o créditos fotográficos/artísticos (textarea, traducible).
- `year`: Año de captura o grabación (texto).

## Uso en Astro
Se renderiza a través de `src/components/storyblok/MediaCard.astro`.

