// Utilidades de agenda. Solo trabajan con los eventos que vienen de Storyblok:
// nunca se añaden eventos de relleno.

const parse = (v: any): Date | null => {
  if (!v) return null;
  const d = new Date(String(v).replace(' ', 'T'));
  return isNaN(d.getTime()) ? null : d;
};

export function getEventDate(item: any): Date | null {
  return parse(item?.sort_date);
}

/** Último día de una producción con varias funciones (o null si es un solo día). */
export function getEventEndDate(item: any): Date | null {
  return parse(item?.end_date);
}

/**
 * Un evento marcado "ocultar hasta el anuncio" no existe para la web: no se pinta en la agenda
 * ni en la home, ni entra en los datos estructurados.
 */
export function isPublicEvent(item: any): boolean {
  return !item?.hide_until_announced;
}

/** La fecha es exacta (día concreto) y se puede usar en datos estructurados. */
export function hasExactDate(item: any): boolean {
  return /^\s*\d{1,2}(\s*[-–]\s*\d{1,2})?\s*$/.test(String(item?.date_label || '')) && !!getEventDate(item);
}

export function isEventUpcoming(item: any, now = new Date()): boolean {
  if (item?.status === 'past') return false;
  // Una producción sigue en "próximas" hasta su última función
  const d = getEventEndDate(item) || getEventDate(item);
  if (!d) return false;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return d >= today;
}

const byDate = (dir: 1 | -1) => (a: any, b: any) =>
  dir * ((getEventDate(a)?.getTime() || 0) - (getEventDate(b)?.getTime() || 0));

export function getUpcomingEvents(items: any[] = []): any[] {
  return items.filter((i) => isPublicEvent(i) && isEventUpcoming(i)).sort(byDate(1));
}

export function getPastEvents(items: any[] = [], limit = 50): any[] {
  return items.filter((i) => isPublicEvent(i) && !isEventUpcoming(i)).sort(byDate(-1)).slice(0, limit);
}

/** Temporada de una fecha, p. ej. "2025/26". Por defecto empieza en septiembre (mes 9). */
export function seasonOf(d: Date, startMonth = 9): string {
  const m = Math.min(12, Math.max(1, Math.round(startMonth || 9))) - 1;
  const y = d.getMonth() >= m ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}/${String(y + 1).slice(2)}`;
}

/** Fechas pasadas agrupadas por temporada, de la más reciente a la más antigua. */
export function groupBySeason(items: any[] = [], startMonth = 9): { season: string; items: any[] }[] {
  const groups = new Map<string, any[]>();
  for (const it of items) {
    const d = getEventDate(it);
    if (!d) continue;
    const s = seasonOf(d, startMonth);
    if (!groups.has(s)) groups.set(s, []);
    groups.get(s)!.push(it);
  }
  return [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([season, items]) => ({ season, items }));
}
