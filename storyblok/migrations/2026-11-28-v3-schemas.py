#!/usr/bin/env python3
"""
Migración de schemas v3 (Belén Castillo).

- Fusiona cada cambio con el schema remoto (conserva los ids de campo de Storyblok).
- Hace PUT/POST a la Management API (región EU) y reescribe storyblok/components/schemas/*.json
  para que el repo coincida con el espacio.
- Solo crea y modifica componentes: no toca historias ni publica nada. Cabe en el plan gratuito.

Uso: python3 storyblok/migrations/2026-11-28-v3-schemas.py [--dry-run]
"""
import json, os, re, sys, time, urllib.request, urllib.error

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SCHEMAS = os.path.join(ROOT, 'storyblok', 'components', 'schemas')
DRY = '--dry-run' in sys.argv

env = {}
for line in open(os.path.join(ROOT, '.env'), encoding='utf-8'):
    m = re.match(r'^\s*([A-Z_]+)\s*=\s*(.*)\s*$', line)
    if m:
        env[m.group(1)] = m.group(2).strip().strip('"\'')
SPACE = env['STORYBLOK_SPACE_ID'].lstrip('#').strip()
TOKEN = env['STORYBLOK_MANAGEMENT_TOKEN'].strip()
BASE = f'https://mapi.storyblok.com/v1/spaces/{SPACE}'


def api(method, path, body=None):
    for attempt in range(6):
        req = urllib.request.Request(BASE + path, method=method,
                                     data=json.dumps(body).encode() if body is not None else None,
                                     headers={'Authorization': TOKEN, 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req) as r:
                txt = r.read().decode()
                return json.loads(txt) if txt else {}
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(1 + attempt)
                continue
            raise RuntimeError(f'{method} {path} -> {e.code}: {e.read().decode()[:600]}')
    raise RuntimeError('rate limited')


# ---------------------------------------------------------------- helpers de campos
def text(desc=None, tr=True, **kw):
    return {'type': 'text', 'translatable': tr, **({'description': desc} if desc else {}), **kw}

def area(desc=None, tr=True, **kw):
    return {'type': 'textarea', 'translatable': tr, **({'description': desc} if desc else {}), **kw}

def rich(desc=None):
    return {'type': 'richtext', 'translatable': True, **({'description': desc} if desc else {})}

def link(desc=None):
    return {'type': 'multilink', 'translatable': False, 'allow_target_blank': True, 'email_link_type': True,
            **({'description': desc} if desc else {})}

def asset(desc=None):
    return {'type': 'asset', 'filetypes': ['images'], **({'description': desc} if desc else {})}

def multiasset(desc=None):
    return {'type': 'multiasset', 'filetypes': ['images'], **({'description': desc} if desc else {})}

def number(desc=None):
    return {'type': 'number', **({'description': desc} if desc else {})}

def boolean(desc=None, default=False):
    return {'type': 'boolean', 'default_value': default, **({'description': desc} if desc else {})}

def option(values, default, desc=None):
    return {'type': 'option', 'use_uuid': True, 'default_value': default,
            'options': [{'name': n, 'value': v} for v, n in values],
            **({'description': desc} if desc else {})}

def bloks(whitelist, desc=None, maximum=None):
    f = {'type': 'bloks', 'restrict_components': True, 'component_whitelist': whitelist,
         **({'description': desc} if desc else {})}
    if maximum:
        f['maximum'] = maximum
    return f


# ---------------------------------------------------------------- componentes
# replace=True sustituye el schema entero (stubs del scaffolding sin contenido);
# si no, los campos se añaden o actualizan sobre el schema remoto.
CHANGES = {
    'press_quote': dict(replace=True, display_name='Press Quote', group='Sections', schema={
        'quote': area('Cita literal, sin comillas (se añaden al pintar).'),
        'source': text('Autor de la cita (persona).'),
        'outlet': text('Medio o institución.'),
        'date_label': text('Fecha visible, p. ej. "7 dic. 2025".'),
        'link': link('Enlace a la fuente original.'),
        'variant': option([('inline', 'En línea'), ('band', 'Banda destacada')], 'inline'),
    }),
    'cta_section': dict(replace=True, display_name='CTA Section', group='Sections', schema={
        'eyebrow': text(),
        'title': text(),
        'description': area(),
        'primary_label': text(),
        'primary_link': link(),
        'secondary_label': text(),
        'secondary_link': link(),
        'theme': option([('light', 'Hueso'), ('mist', 'Niebla salvia'), ('night', 'Verde noche')], 'light'),
    }),
    'production_card': dict(create=True, display_name='Production Card', group='Content Items',
        description='Fila tipográfica de una producción: obra en cursiva, rol en nogal y teatro/ciudad.', schema={
        'work': text('Título de la obra (se pinta en Bodoni cursiva).'),
        'composer': text('Compositor, p. ej. "Donizetti".'),
        'role': text('Rol de Belén, p. ej. "Maestra repetidora".'),
        'venue': text('Teatro, sala o festival.'),
        'city': text(),
        'conductor': text('Director/a musical (solo el nombre).', tr=False),
        'notes': area('Línea opcional, p. ej. "Con Mar Morán, soprano".'),
        'year_label': text('Año o temporada visible.'),
        'sort_year': number('Año para ordenar (más reciente primero).'),
        'image': asset(),
        'image_alt': text(),
        'link': link(),
    }),
    'wide_image_quote': dict(create=True, display_name='Wide Image Quote', group='Sections',
        description='Foto a sangre con una frase en Bodoni cursiva y el crédito.', schema={
        'image': asset(),
        'image_alt': text(),
        'quote': area(),
        'credit': text('Pie y crédito, p. ej. "Recital lírico. Foto: Ferdi Pérez".'),
        'object_position': text('Encuadre en escritorio (CSS object-position), p. ej. "30% 40%".', tr=False),
        'object_position_mobile': text('Encuadre en móvil, p. ej. "12% 40%".', tr=False),
    }),
    'audience_split': dict(create=True, display_name='Audience Split', group='Sections',
        description='Contacto a dos voces: dos columnas (teatros y producciones / cantantes).', schema={
        'title': text(),
        'left_title': text(),
        'left_text': area(),
        'left_link_label': text(),
        'left_link': link(),
        'right_title': text(),
        'right_text': area(),
        'right_link_label': text(),
        'right_link': link(),
        'theme': option([('night', 'Verde noche'), ('light', 'Hueso')], 'night'),
    }),
    'media_gallery': dict(replace=True, display_name='Media Gallery', group='Sections', schema={
        'title': text(),
        'description': area(),
        'images': multiasset('Usa el título del asset como pie y el copyright como crédito.'),
        'layout': option([('grid', 'Rejilla'), ('mosaic', 'Mosaico')], 'mosaic'),
    }),
    'home_hero_section': dict(schema={
        'subtitle': text('Línea en Bodoni cursiva bajo el nombre, p. ej. "pianista y répétiteur".'),
        'secondary_cta_text': text(),
        'secondary_cta_link': link(),
        'image_position': option([('right_full', 'Derecha a toda altura'), ('top', 'Arriba')], 'right_full'),
        'object_position': text('Encuadre de la foto (CSS object-position), p. ej. "62% 40%".', tr=False),
        'is_lcp': boolean('Es la imagen principal de la página (carga prioritaria).', True),
    }),
    'image_text_section': dict(schema={
        'lead': text('Frase en cursiva bajo el título.'),
        'image_alt': text(),
        'image_frame': option([('none', 'Sin marco'), ('oval', 'Óvalo con doble anillo')], 'none'),
        'background': option([('none', 'Hueso'), ('mist', 'Niebla salvia')], 'none'),
        'cta_label': text(),
        'cta_link': link(),
    }),
    'editorial_text_section': dict(schema={
        'variant': option([('default', 'Texto'), ('statement', 'Declaración (titular grande)')], 'default'),
    }),
    'featured_works_section': dict(schema={
        'items': bloks(['work_highlight_card', 'production_card'], 'Producciones (Production Card) o tarjetas de obra.'),
    }),
    'works_catalog_group': dict(schema={
        'items': bloks(['work_catalog_item', 'works_catalog_separator', 'production_card']),
    }),
    'event_highlight_item': dict(schema={
        'venue': text('Sala o teatro.'),
        'performers': text('Con quién toca, p. ej. "Mar Morán, soprano".'),
        'role': text('Rol de Belén, p. ej. "Pianista".'),
    }),
    'upcoming_highlights_section': dict(schema={
        'source': option([('agenda', 'Desde la historia Agenda'), ('manual', 'Eventos de este bloque')], 'agenda',
                         'Con "agenda" se leen los eventos de la página Agenda (sin duplicarlos).'),
        'empty_state_text': area('Texto si no hay fechas próximas.'),
    }),
    'contact_page': dict(schema={
        'seo': bloks(['seo'], maximum=1),
        'sections': bloks(['audience_split', 'cta_section', 'press_quote']),
    }),
    'media_page': dict(schema={
        'gallery': bloks(['media_gallery']),
    }),
}


def clean_local(schema):
    out = {}
    for k, v in schema.items():
        v = {kk: vv for kk, vv in v.items() if kk != 'id'}
        out[k] = v
    return out


def main():
    remote = {c['name']: c for c in api('GET', '/components')['components']}
    groups = {g['name']: g['uuid'] for g in api('GET', '/component_groups').get('component_groups', [])}
    for name, ch in CHANGES.items():
        cur = remote.get(name)
        if ch.get('replace') or not cur:
            base = {}
        else:
            base = dict(cur['schema'])
        maxpos = max([v.get('pos', 0) for v in base.values()] + [0])
        for i, (field, spec) in enumerate(ch['schema'].items()):
            prev = base.get(field, {})
            merged = {**spec}
            if 'id' in prev:
                merged['id'] = prev['id']
            merged['pos'] = prev.get('pos', maxpos + 1 + i) if not ch.get('replace') and not ch.get('create') else i
            base[field] = merged
        comp = {
            'name': name,
            'display_name': ch.get('display_name') or (cur or {}).get('display_name') or name,
            'schema': base,
            'is_root': (cur or {}).get('is_root', False),
            'is_nestable': (cur or {}).get('is_nestable', True),
        }
        if ch.get('description'):
            comp['description'] = ch['description']
        g = ch.get('group')
        if g and g in groups:
            comp['component_group_uuid'] = groups[g]
        if DRY:
            print('DRY', name, list(base.keys()))
        elif cur:
            api('PUT', f"/components/{cur['id']}", {'component': comp})
            print('updated', name)
        else:
            api('POST', '/components', {'component': comp})
            print('created', name)

    # Reescribe los schemas del repo con lo que hay en el espacio
    if not DRY:
        remote = {c['name']: c for c in api('GET', '/components')['components']}
        for name in sorted(set(CHANGES) | {f[:-5] for f in os.listdir(SCHEMAS) if f.endswith('.json')}):
            c = remote.get(name)
            if not c:
                continue
            group_name = next((gn for gn, gu in groups.items() if gu == c.get('component_group_uuid')), None)
            prev_path = os.path.join(SCHEMAS, f'{name}.json')
            if not group_name and os.path.exists(prev_path):
                group_name = json.load(open(prev_path, encoding='utf-8'))['component'].get('component_group_name')
            group_name = group_name or CHANGES.get(name, {}).get('group')
            local = {'component': {
                'name': c['name'],
                'display_name': c.get('display_name') or c['name'],
                **({'description': c['description']} if c.get('description') else {}),
                **({'component_group_name': group_name} if group_name else {}),
                'is_root': c.get('is_root', False),
                'is_nestable': c.get('is_nestable', True),
                'schema': clean_local(c['schema']),
            }}
            with open(os.path.join(SCHEMAS, f'{name}.json'), 'w', encoding='utf-8') as fh:
                json.dump(local, fh, ensure_ascii=False, indent=2)
                fh.write('\n')
        print('local schemas written')


if __name__ == '__main__':
    main()
