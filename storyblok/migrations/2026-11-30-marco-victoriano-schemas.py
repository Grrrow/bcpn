#!/usr/bin/env python3
"""
Prueba de marco victoriano (solo rama preview): el campo "Marco" del blok image_text_section
("Sobre Belén" en la home) gana dos variantes. Solo componentes; no publica nada.
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
option = m.option

frame = option([
    ('none', 'Ninguno'),
    ('oval', 'Óvalo con doble anillo'),
    ('victorian_corners', 'Victoriano: rectangular con cantoneras'),
    ('victorian_oval', 'Victoriano: óvalo ornamentado'),
], 'none', 'Marco decorativo de la foto. "Ninguno" la muestra sin marco.')
frame['display_name'] = 'Marco'

m.CHANGES = {'image_text_section': dict(schema={'image_frame': frame})}

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    m.main()
