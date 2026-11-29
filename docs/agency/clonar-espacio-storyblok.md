# Clonar un espacio de Storyblok a otra cuenta

Script: `storyblok/migrations/clone-space.mjs`. Usa la Management API de la región EU, no tiene dependencias y no guarda secretos en el repositorio.

## Cuándo usarlo

Para pasar la web de un artista del espacio de la agencia a una cuenta suya, o al revés, sin perder nada.

## Variables en `.env`

Nunca van al repositorio.

| Variable | Qué es |
|---|---|
| `STORYBLOK_MANAGEMENT_TOKEN_OLD` | Token personal de la cuenta de **origen**. Solo se usa para leer |
| `STORYBLOK_SPACE_ID` | ID del espacio de origen |
| `STORYBLOK_MANAGEMENT_TOKEN` | Token personal de la cuenta de **destino** |

Al terminar, el script añade `STORYBLOK_SPACE_ID_NEW` y `STORYBLOK_TOKEN_NEW` (el token de preview del espacio nuevo) sin imprimirlos.

## Uso

```bash
node storyblok/migrations/clone-space.mjs --dry-run
```

```bash
node storyblok/migrations/clone-space.mjs
```

Con `--name "Otro nombre"` se cambia el nombre del espacio nuevo. Por defecto es el mismo que el de origen.

## Qué copia

1. **Espacio:** nombre, dominio de preview (Visual Editor), idiomas, idioma por defecto y entornos.
2. **Componentes:**
   - grupos de componentes;
   - componentes con esquema, icono, color, imagen y whitelists (con los UUID de grupo reasignados);
   - presets;
   - borra los componentes de ejemplo que trae un espacio nuevo (grid, feature, teaser).
3. **Datasources:** con sus entradas y dimensiones.
4. **Assets:**
   - carpetas de assets, respetando la jerarquía;
   - cada asset se descarga, se sube y se le copian alt, título, copyright, fuente, punto focal y `meta_data` (traducciones del alt y del título);
   - se construye un mapa de URL e ID viejos a nuevos.
5. **Historias y carpetas:**
   - jerarquía, slug, posición y contenido de la versión más reciente (borrador), con las traducciones de campo `__i18n__en`;
   - las URL e ID de assets se reescriben al espacio nuevo;
   - en una segunda pasada, los enlaces internos (`linktype: story`) pasan al UUID nuevo;
   - la historia "home" de ejemplo del espacio nuevo se reutiliza.
6. **Nada se publica** en el destino y **nada se escribe** en el origen.

## Verificación

- Recuentos de componentes, grupos, presets, datasources, carpetas, assets e historias entre los dos espacios.
- Dos builds de borrador, uno contra cada espacio (`--outDir` distinto y `STORYBLOK_TOKEN` del espacio correspondiente), comparados archivo a archivo.
- Solo deben cambiar las URL de las imágenes (llevan el ID del espacio) y los atributos `data-blok-c` / `data-blok-uid` del editor visual.

## Limitaciones conocidas

- Con un token personal no se pueden crear API keys. Por eso el script usa el token de preview que el espacio nuevo trae de serie (`first_token`).
- No copia colaboradores, webhooks, roles, flujos de trabajo ni el historial de versiones.
- Después de copiar hay que revisar el plan del espacio nuevo, porque la cuenta de destino decide los límites.

## Después del clonado: qué reconectar al cambiar de espacio

- **Vercel**, en Preview y Production: `STORYBLOK_TOKEN` (token de preview del espacio nuevo) y `STORYBLOK_SPACE_ID`. Después, volver a desplegar.
- **Rewrite de imágenes** `/sbimg` → `a.storyblok.com`: no depende del ID del espacio. Las URL de imagen las genera el build a partir del contenido.
- **Visual Editor:** el dominio de preview se copia, pero hay que comprobarlo en *Settings > Visual Editor* del espacio nuevo.
- **Webhook de publicación** en Storyblok → Deploy Hook de Vercel: hay que crearlo de nuevo en el espacio nuevo.
- **Colaboradores:** invitar a la agencia al espacio nuevo.
- **Scripts del proyecto** que usan `STORYBLOK_MANAGEMENT_TOKEN` + `STORYBLOK_SPACE_ID`:
  - `storyblok/migrations/*.py`, `sb.mjs` y `backup.mjs`;
  - `scripts/storyblok-*.ts`.
  Mientras el `.env` mezcle el token nuevo con el ID viejo **no se deben ejecutar**: fallarían con 401 o 404. Al cambiar de espacio, `STORYBLOK_SPACE_ID` pasa a ser el nuevo.
