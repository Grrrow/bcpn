# News Page (`news_page`)

## Descripción
Página principal para el archivo y visualización de noticias, artículos de prensa y comunicados.

## Campos
- `title`: Título de la página de noticias (texto, traducible).
- `intro`: Entradilla o descripción de la sala de prensa (textarea, traducible).
- `featured_article`: Artículo destacado en cabecera (bloks).
- `articles`: Lista de tarjetas de artículos (`article_card`).
- `page_theme`: Tema visual de la página.
- `show_header` / `show_footer`: Indicadores de diseño global.

## Uso en Astro
Se renderiza a través de `src/components/storyblok/NewsPage.astro`.

