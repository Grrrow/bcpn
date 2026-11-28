#!/usr/bin/env python3
"""
Schemas v3.5 (comentarios de Belén): compositor y enlace en cada fecha, y fechas pasadas
limitadas a la temporada más reciente (configurable). Solo componentes; no publica nada.
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
text, option, number, link = m.text, m.option, m.number, m.link

m.CHANGES = {
    'event_highlight_item': dict(schema={
        'composer': text('Compositor o compositora de la obra (sobre todo en producciones), p. ej. "Puccini".'),
        'details_label': text('Texto del enlace de entradas o información, p. ej. "Entradas" o "Más información". Déjalo vacío si no hay enlace.'),
        'details_link': link('Enlace de entradas o información (web del teatro o festival). Solo se muestra en fechas futuras.'),
    }),
    'agenda_events_section': dict(schema={
        'past_seasons': option([('latest', 'Solo la temporada más reciente'), ('all', 'Todas las temporadas')], 'latest',
                               'Qué fechas pasadas se muestran. Con "Solo la temporada más reciente" se ven las de la última temporada que tenga fechas.'),
        'season_start_month': number('Mes en que empieza cada temporada (1 = enero … 9 = septiembre). Por defecto, 9.'),
    }),
}

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    m.main()
