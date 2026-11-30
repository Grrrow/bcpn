#!/usr/bin/env python3
"""
Repertorio por categorías configurables (rama preview).

- Datasource "categorias-repertorio" con dimensión "en". Cada entrada:
    Nombre = título en español (lo que ve el editor y el encabezado ES),
    Valor  = identificador estable sin espacios (lo que guarda cada ficha),
    columna English = título en inglés (encabezado EN).
  El orden de las entradas es el orden de las secciones en la web.
- production_card.category: opción que lee de ese datasource.
- works_catalog_page.group_by: "Por grupos" (como hasta ahora) o "Por categoría".
- interface_texts.works_uncategorized: título para fichas sin categoría.
Solo esquema y datasource: no toca historias ni publica. Idempotente (no duplica entradas).
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
option, text = m.option, m.text

SLUG = 'categorias-repertorio'
ENTRIES = [('Ópera', 'opera', 'Opera'), ('Zarzuela', 'zarzuela', 'Zarzuela'), ('Recitales', 'recital', 'Recitals')]


def ensure_datasource():
    ds = next((d for d in m.api('GET', '/datasources')['datasources'] if d['slug'] == SLUG), None)
    if not ds:
        ds = m.api('POST', '/datasources', {'datasource': {
            'name': 'Categorías de repertorio', 'slug': SLUG,
            'dimensions_attributes': [{'name': 'English', 'entry_value': 'en'}]}})['datasource']
        print('datasource creado', SLUG)
    dim = next(d for d in ds['dimensions'] if d['entry_value'] == 'en')
    existing = {e['value']: e for e in m.api('GET', f"/datasource_entries?datasource_id={ds['id']}&per_page=100")['datasource_entries']}
    for name, value, en in ENTRIES:
        e = existing.get(value)
        if not e:
            e = m.api('POST', '/datasource_entries', {'datasource_entry': {'name': name, 'value': value, 'datasource_id': ds['id']}})['datasource_entry']
            print('entrada', value)
        m.api('PUT', f"/datasource_entries/{e['id']}", {'datasource_entry': {'name': name, 'value': value, 'dimension_value': en}, 'dimension_id': dim['id']})


category = option([], '', 'Sección de Repertorio en la que aparece. Las categorías se crean, renombran y ordenan en Datasources → "Categorías de repertorio". Sin categoría, la ficha va al final.')
category.update({'source': 'internal', 'datasource_slug': SLUG, 'display_name': 'Categoría'})
category.pop('options', None)
category.pop('default_value', None)

group_by = option([('groups', 'Por grupos (los bloques de abajo)'), ('category', 'Por categoría (Ópera, Zarzuela…)')], 'groups',
                  'Cómo se ordenan las producciones en la página.')
group_by['display_name'] = 'Agrupar producciones'

m.CHANGES = {
    'production_card': dict(schema={'category': category}),
    'works_catalog_page': dict(schema={'group_by': group_by}),
    'interface_texts': dict(schema={'works_uncategorized': text('Título de la sección de fichas sin categoría en Repertorio, p. ej. "Otras producciones".')}),
}

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    if not m.DRY:
        ensure_datasource()
    m.main()
