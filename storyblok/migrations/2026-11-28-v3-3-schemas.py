#!/usr/bin/env python3
"""
Schemas v3.3: agenda 2027 de Belén.
- event_highlight_item: fecha de fin, tipo de evento (MusicEvent / TheaterEvent), organizador
  y "ocultar hasta el anuncio" (no se pinta en ninguna parte ni entra en el JSON-LD).
- agenda_events_section: título de la sección de fechas pasadas por temporadas.
Solo componentes; no toca historias ni publica.
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
text, area, option, boolean = m.text, m.area, m.option, m.boolean


def datetime_field(desc):
    return {'type': 'datetime', 'translatable': False, 'disable_time': False, 'description': desc}


m.CHANGES = {
    'event_highlight_item': dict(schema={
        'end_date': datetime_field('Último día (producciones con varias funciones). Vacío si es un solo día.'),
        'event_type': option([('concert', 'Concierto'), ('recital', 'Recital'), ('production', 'Producción escénica (ópera, zarzuela)'),
                              ('other', 'Otro (conferencia, clase…)')], 'concert',
                             'Define el tipo en los datos estructurados: concierto y recital = MusicEvent; producción = TheaterEvent.'),
        'organizer': text('Organiza o colabora, p. ej. "Ayuntamiento de Oviedo".'),
        'hide_until_announced': boolean('Ocultar hasta el anuncio oficial: no sale en la web, ni en la home, ni en los datos estructurados.', False),
    }),
    'agenda_events_section': dict(schema={
        'seasons_label': text('Título de las fechas pasadas, agrupadas por temporada (sep.–ago.).'),
    }),
}

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    m.main()
