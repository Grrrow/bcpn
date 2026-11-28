#!/usr/bin/env python3
"""
Migración de schemas v3.1 (feedback de Borja, 2026-11-28).

Reutiliza el motor de 2026-11-28-v3-schemas.py (fusiona con el schema remoto y conserva ids)
con una lista nueva de cambios. Solo crea y modifica componentes: no toca historias ni publica.

Uso: python3 storyblok/migrations/2026-11-28-v3-1-schemas.py [--dry-run]
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
text, area, link, asset, number, boolean, option, bloks = m.text, m.area, m.link, m.asset, m.number, m.boolean, m.option, m.bloks

m.CHANGES = {
    # Punto 3: la declaración puede ir con foto y con una lista de créditos (teatros, ciudades)
    'credit_item': dict(create=True, display_name='Credit Item', group='Content Items',
        description='Línea de créditos: un teatro o festival y su ciudad.', schema={
        'name': text('Teatro, festival o institución.'),
        'detail': text('Ciudad u otro dato breve.'),
    }),
    'editorial_text_section': dict(schema={
        'image': asset('Solo en la variante "Declaración": foto vertical que acompaña la frase.'),
        'image_alt': text(),
        'image_caption': text('Pie y crédito de la foto.'),
        'credits': bloks(['credit_item'], 'Solo en "Declaración": lista de teatros y ciudades bajo la frase.'),
        'footnote': area('Línea final, p. ej. con qué directores ha trabajado.'),
    }),
    # Punto 5: el texto puede ir a la izquierda o a la derecha para no tapar a nadie
    'wide_image_quote': dict(schema={
        'caption_position': option([('left', 'Abajo a la izquierda'), ('right', 'Abajo a la derecha')], 'left',
                                   'Dónde va la frase sobre la foto (en móvil va siempre debajo).'),
    }),
    # Punto 9: enlace a vídeo en cada fila de repertorio
    'production_card': dict(schema={
        'video_link': link('Vídeo de esta obra o programa (YouTube).'),
        'video_label': text('Texto del enlace, p. ej. "Ver vídeo".'),
    }),
    # Punto 10: estado vacío de agenda con llamada a la acción
    'agenda_events_section': dict(schema={
        'empty_cta_label': text('Botón del estado vacío, p. ej. "Proponer una fecha".'),
        'empty_cta_link': link(),
    }),
    'upcoming_highlights_section': dict(schema={
        'empty_cta_label': text('Botón del estado vacío, p. ej. "Proponer una fecha".'),
        'empty_cta_link': link(),
    }),
    # Punto 12: vídeo con fachada ligera (youtube-nocookie, el iframe se carga al hacer clic)
    'video_embed': dict(replace=True, display_name='Video Embed', group='Content Items',
        description='Vídeo de YouTube con fachada ligera: solo carga el reproductor al hacer clic.', schema={
        'title': text('Obra o título del vídeo.'),
        'description': area('Contexto: con quién, dónde y cuándo.'),
        'video_url': text('URL de YouTube (watch, youtu.be o embed).', tr=False),
        'performers': text('Intérpretes, p. ej. "Mar Morán, soprano".'),
        'date_label': text('Fecha visible, p. ej. "Agosto de 2026".'),
        'upload_date': text('Fecha de publicación AAAA-MM-DD (para el JSON-LD VideoObject).', tr=False),
        'duration': text('Duración visible, p. ej. "3:30".', tr=False),
        'thumbnail': asset('Miniatura propia (opcional). Si no hay, se usa la de YouTube.'),
        'thumbnail_alt': text(),
    }),
    'media_page': dict(schema={
        'videos_title': text(),
        'videos_intro': area(),
        'videos': bloks(['video_embed']),
        'gallery': bloks(['media_gallery']),
    }),
    'media_gallery': dict(schema={
        'layout': option([('grid', 'Rejilla'), ('mosaic', 'Mosaico'), ('editorial', 'Editorial (pares con desfase)')], 'editorial'),
    }),
    # Punto 8: llamada a la acción al final de repertorio y agenda
    'works_catalog_page': dict(schema={
        'hero_image': bloks(['editorial_image_section'], maximum=1),
        'cta': bloks(['cta_section'], maximum=1),
    }),
    'agenda_page': dict(schema={
        'cta': bloks(['cta_section'], maximum=1),
    }),
}

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    m.main()
