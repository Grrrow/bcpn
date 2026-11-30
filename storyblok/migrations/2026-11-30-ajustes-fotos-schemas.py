#!/usr/bin/env python3
"""
Ajustes de foto configurables (rama preview): tamaño, alineación y espacios con opciones cerradas
en image_text_section y editorial_image_section. Solo esquema: no toca historias ni publica.
Los valores vacíos de las historias se pintan igual que antes (los valores por defecto viven en el código).

En editorial_image_section se quitan spacing_top/spacing_bottom: nunca tuvieron efecto en la web
(los datos que tengan las historias se quedan, pero dejan de verse en el editor).
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
option = m.option

SPACE = [('none', 'Ninguno'), ('small', 'Pequeño'), ('medium', 'Medio'), ('large', 'Grande')]

def labelled(field, name):
    field['display_name'] = name
    return field

def spacing(default_y):
    return {
        'image_padding_top': labelled(option(SPACE, default_y, 'Espacio por encima del bloque. Se adapta solo al tamaño de pantalla.'), 'Espacio arriba'),
        'image_padding_bottom': labelled(option(SPACE, default_y, 'Espacio por debajo del bloque. Se adapta solo al tamaño de pantalla.'), 'Espacio abajo'),
        'image_padding_left': labelled(option(SPACE, 'none', 'Margen extra a la izquierda. En móvil no se aplica: la foto va a todo el ancho.'), 'Espacio a la izquierda'),
        'image_padding_right': labelled(option(SPACE, 'none', 'Margen extra a la derecha. En móvil no se aplica: la foto va a todo el ancho.'), 'Espacio a la derecha'),
    }

m.CHANGES = {
    'image_text_section': dict(schema={
        'image_position': labelled(option([('left', 'A la izquierda del texto'), ('right', 'A la derecha del texto')], 'left',
                                          'En móvil la foto va siempre encima del texto.'), 'Posición de la foto'),
        'image_size': labelled(option([('small', 'Pequeño'), ('medium', 'Mediano'), ('large', 'Grande'), ('full', 'Ancho completo')], 'medium',
                                      'Ancho de la foto en escritorio. "Ancho completo" la pone encima del texto; si es vertical, se recorta apaisada. En móvil siempre ocupa todo el ancho.'),
                              'Tamaño de la foto'),
        **spacing('large'),
    }),
    'editorial_image_section': dict(schema={
        'image_width': labelled(option([('narrow', 'Pequeño'), ('medium', 'Mediano'), ('wide', 'Grande'), ('full', 'Ancho completo (a sangre)')], 'wide',
                                       'En móvil la foto ocupa siempre todo el ancho.'), 'Tamaño de la foto'),
        'image_align': labelled(option([('left', 'Izquierda'), ('center', 'Centro'), ('right', 'Derecha')], 'center',
                                       'Solo se nota con tamaño Pequeño o Mediano.'), 'Alineación'),
        **spacing('medium'),
    }),
}

REMOVE = {'editorial_image_section': ['spacing_top', 'spacing_bottom']}

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    if not m.DRY:
        comps = {c['name']: c for c in m.api('GET', '/components')['components']}
        for name, fields in REMOVE.items():
            c = comps[name]
            schema = {k: v for k, v in c['schema'].items() if k not in fields}
            m.api('PUT', f"/components/{c['id']}", {'component': {'name': name, 'display_name': c.get('display_name') or name, 'schema': schema,
                                                                   'is_root': c.get('is_root', False), 'is_nestable': c.get('is_nestable', True),
                                                                   **({'component_group_uuid': c['component_group_uuid']} if c.get('component_group_uuid') else {})}})
            print('removed', name, fields)
    m.main()
