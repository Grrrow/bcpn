#!/usr/bin/env python3
"""
SEO de entidad (rama preview): dos campos nuevos en Site identity (global-config).
- occupations: oficios, uno por línea → Person.hasOccupation.
- website_alternate_names: variantes del nombre del sitio → WebSite.alternateName
  (ayuda a que Google muestre "Belén Castillo" como nombre del sitio).
Solo esquema: no toca historias ni publica.
"""
import importlib.util, os

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('v3schemas', os.path.join(HERE, '2026-11-28-v3-schemas.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
area = m.area

occ = area('Oficios de la artista, uno por línea (p. ej. "Pianista acompañante", "Maestra repetidora"). Lo leen Google y los asistentes de IA.')
occ['display_name'] = 'Oficios'
alt = area('Otras formas de llamar a la web, una por línea (p. ej. "Belén Castillo pianista"). Google las usa para el nombre del sitio en los resultados.', tr=False)
alt['display_name'] = 'Nombres alternativos de la web'

m.CHANGES = {'site_identity': dict(schema={'occupations': occ, 'website_alternate_names': alt})}

if __name__ == '__main__':
    m.DRY = '--dry-run' in os.sys.argv
    m.main()
