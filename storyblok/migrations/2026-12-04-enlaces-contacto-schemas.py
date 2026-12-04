#!/usr/bin/env python3
"""
Enlazado interno y texto de Contacto (rama preview). Solo esquema: no toca historias ni publica.
- wide_image_quote: enlace opcional bajo la frase (p. ej. "Ver vídeos y fotos" → Multimedia).
- contact_page.intro_text: texto (richtext) bajo el subtítulo: tipo de encargos y qué incluir en una petición.
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
text, link, rich = m.text, m.link, m.rich

def named(field, name):
    field['display_name'] = name
    return field

m.CHANGES = {
    'wide_image_quote': dict(schema={
        'cta_label': named(text('Texto del enlace bajo la frase, p. ej. "Ver vídeos y fotos". Vacío = sin enlace.'), 'Texto del enlace'),
        'cta_link': named(link('Página a la que lleva (p. ej. Multimedia).'), 'Enlace'),
    }),
    'contact_page': dict(schema={
        'intro_text': named(rich('Texto bajo el subtítulo: qué encargos acepta y qué conviene contar en el mensaje.'), 'Texto'),
    }),
}

# "body" no se usa en contact_page: en las páginas, `body` es la lista de bloques (lo lee el preload del hero)
REMOVE = {'contact_page': ['body']}

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    if not m.DRY:
        comps = {c['name']: c for c in m.api('GET', '/components')['components']}
        for name, fields in REMOVE.items():
            c = comps[name]
            if any(f in c['schema'] for f in fields):
                schema = {k: v for k, v in c['schema'].items() if k not in fields}
                m.api('PUT', f"/components/{c['id']}", {'component': {
                    'name': name, 'display_name': c.get('display_name') or name, 'schema': schema,
                    'is_root': c.get('is_root', False), 'is_nestable': c.get('is_nestable', True),
                    **({'component_group_uuid': c['component_group_uuid']} if c.get('component_group_uuid') else {})}})
                print('quitado', name, fields)
    m.main()
