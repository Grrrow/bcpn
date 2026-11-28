# Article Card (`article_card`)

## Descripción
Tarjeta individual para mostrar un artículo de prensa, reseña crítica, entrevista o publicación en listados editoriales y de noticias.

## Campos
- `title`: Título del artículo o titular (texto, traducible).
- `publication`: Medio de comunicación o publicación donde apareció (texto).
- `date`: Fecha de publicación (fecha o texto).
- `summary`: Resumen o entradilla del artículo (textarea, traducible).
- `image`: Imagen de portada o recorte de prensa (asset).
- `link`: Enlace externo al artículo original o archivo PDF (multilink).
- `category`: Categoría o tipo de publicación (ej. Reseña, Entrevista, Ensayo).

## Uso en Astro
Se renderiza a través de `src/components/storyblok/ArticleCard.astro`.

