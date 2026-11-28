#!/usr/bin/env python3
"""
Schemas v3.4 (revisión del storyblok-expert): todo texto que se ve o que leen Google y los
lectores de pantalla es editable desde Storyblok.

- Nuevo blok `interface_texts` ("Textos de interfaz") dentro de global_config: botones, avisos,
  etiquetas de accesibilidad, página 404, etc., en es/en. El código guarda el mismo texto solo
  como red de seguridad si un campo se deja vacío.
- Solo componentes; no toca historias ni publica.
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
text, area, bloks = m.text, m.area, m.bloks

# (campo, descripción para Belén). Todos traducibles.
FIELDS = [
    # Navegación y accesibilidad
    ('nav_skip', 'Enlace oculto para saltar al contenido (lo usan teclado y lectores de pantalla). Ej.: "Saltar al contenido".'),
    ('nav_menu', 'Botón del menú en el móvil. Ej.: "Menú".'),
    ('nav_close', 'Botón para cerrar el menú en el móvil. Ej.: "Cerrar menú".'),
    ('nav_main', 'Nombre del menú principal para lectores de pantalla. Ej.: "Principal".'),
    ('nav_home', 'Nombre del enlace a la portada para lectores de pantalla. Ej.: "Inicio".'),
    ('lang_label', 'Nombre del selector de idioma para lectores de pantalla. Ej.: "Idioma".'),
    ('lang_es', 'Nombre del idioma español en el selector (lo leen los lectores de pantalla). Ej.: "Español".'),
    ('lang_en', 'Nombre del idioma inglés en el selector. Ej.: "English".'),
    ('footer_social', 'Nombre de la lista de redes del pie para lectores de pantalla. Ej.: "Perfiles".'),
    ('a11y_new_tab', 'Aviso para lectores de pantalla cuando un enlace se abre en otra pestaña. Ej.: "se abre en una pestaña nueva".'),
    # Agenda
    ('agenda_upcoming', 'Título de reserva de las próximas fechas (si la sección no tiene el suyo). Ej.: "Próximas fechas".'),
    ('agenda_past', 'Título de reserva de las fechas pasadas. Ej.: "Actuaciones pasadas".'),
    ('agenda_recent', 'Título de reserva de las últimas actuaciones en la portada. Ej.: "Últimas actuaciones".'),
    ('agenda_empty', 'Texto de reserva si no hay fechas próximas (si la sección no tiene el suyo).'),
    ('agenda_all', 'Enlace de reserva a la agenda completa. Ej.: "Ver toda la agenda".'),
    ('agenda_with', 'Palabra delante de los intérpretes de cada fecha. Ej.: "Con".'),
    ('agenda_season', 'Palabra delante de cada temporada en las fechas pasadas. Ej.: "Temporada".'),
    # Repertorio, vídeo y fotos
    ('works_all', 'Enlace de reserva al repertorio completo. Ej.: "Ver todo el repertorio".'),
    ('works_conductor', 'Etiqueta delante del director en cada producción. Ej.: "Dirección musical:".'),
    ('works_video', 'Enlace de reserva al vídeo de una obra. Ej.: "Ver vídeo".'),
    ('video_play', 'Botón de reproducir vídeo (lo leen los lectores de pantalla). Ej.: "Reproducir vídeo".'),
    ('media_videos', 'Título de reserva de la sección de vídeos. Ej.: "Vídeos".'),
    ('photo_credit', 'Palabra delante del autor de cada foto. Ej.: "Foto".'),
    ('contact_email', 'Etiqueta de reserva sobre el email de contacto. Ej.: "Email".'),
    # Página no encontrada (404)
    ('not_found_title', 'Titular de la página de error 404 (página no encontrada).'),
    ('not_found_text', 'Texto de la página 404.'),
    ('not_found_link', 'Enlace de la página 404 para volver a la portada.'),
    ('image_fallback_alt', 'Descripción de reserva de una imagen sin texto alternativo. Ej.: "Imagen".'),
    ('breadcrumb_label', 'Nombre de las migas de pan para lectores de pantalla. Ej.: "Ruta de navegación".'),
]

m.CHANGES = {
    # v3.5: sin noticias; replace=True quita del blok los campos news_* que ya no se usan
    'interface_texts': dict(create=True, replace=True, display_name='Textos de interfaz', group='Global',
        description='Textos pequeños de la web (botones, avisos, accesibilidad, página 404). Si dejas uno vacío, se usa el texto de siempre.',
        schema={k: text(d) for k, d in FIELDS}),
    'global_config': dict(schema={
        'interface_texts': bloks(['interface_texts'], 'Textos de interfaz de toda la web (uno solo).', maximum=1),
    }),
}
m.CHANGES['interface_texts']['schema']['agenda_empty'] = area(dict(FIELDS)['agenda_empty'])
m.CHANGES['interface_texts']['schema']['not_found_text'] = area(dict(FIELDS)['not_found_text'])

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    m.main()
