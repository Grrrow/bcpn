#!/usr/bin/env python3
"""
Schemas v3.2: auditoría de contenido (todo lo que era contenido escrito en Astro pasa a Storyblok).
Solo crea y modifica componentes; no toca historias ni publica.

Uso: python3 storyblok/migrations/2026-11-28-v3-2-schemas.py [--dry-run]
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
text, area = m.text, m.area

m.CHANGES = {
    # Entidad Person del JSON-LD (antes en src/utils/schema.ts)
    'site_identity': dict(schema={
        'alternate_names': area('Otras formas del nombre, una por línea (JSON-LD alternateName).', tr=False),
        'nationality': text('País de nacionalidad (JSON-LD).'),
        'birth_place': text('Lugar de nacimiento (JSON-LD).'),
        'knows_about': area('Especialidades, una por línea (JSON-LD knowsAbout).'),
        'awards': area('Premios, uno por línea (JSON-LD award).'),
        'alumni_of': area('Centros de formación, uno por línea (JSON-LD alumniOf).', tr=False),
    }),
    # Pie: "Mérida · Madrid · Milán" (antes en el diccionario i18n)
    'footer_config': dict(schema={
        'places_text': text('Ciudades o línea breve del pie, p. ej. "Mérida · Madrid · Milán".'),
    }),
    # Títulos de los grupos de la agenda (antes en el diccionario i18n)
    'agenda_events_section': dict(schema={
        'upcoming_label': text('Título del grupo de próximas fechas.'),
        'past_label': text('Título del grupo de fechas pasadas.'),
    }),
    'upcoming_highlights_section': dict(schema={
        'recent_label': text('Título de las últimas actuaciones (si no hay próximas).'),
    }),
    # Etiqueta encima del email (antes en el diccionario i18n)
    'contact_page': dict(schema={
        'email_label': text('Etiqueta sobre el email, p. ej. "Email".'),
    }),
}

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    m.main()
