/**
 * Zona horaria para MOSTRAR fechas. La API y la base guardan y devuelven todo en
 * UTC ISO 8601 (como pide el enunciado); el Front solo convierte al presentar y
 * al filtrar, para que "1 dic" sea el 1 de diciembre de quien usa la app.
 *
 * El navegador guarda su zona en una cookie para que el servidor de Next
 * renderice ya en esa zona (sin saltos al hidratar). Sin cookie se usa UTC.
 */
export const TZ_COOKIE = 'upc_tz';
export const DEFAULT_TZ = 'UTC';

/** Guarda la zona del navegador en la cookie (solo en el cliente). */
export function rememberBrowserTimeZone(): string | null {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!isTimeZone(tz)) return null;
  document.cookie = `${TZ_COOKIE}=${encodeURIComponent(tz)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  return tz;
}

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const cache = new Map<string, Intl.DateTimeFormat>();
function formatter(key: string, make: () => Intl.DateTimeFormat) {
  let f = cache.get(key);
  if (!f) {
    f = make();
    cache.set(key, f);
  }
  return f;
}

/** "2 dic 2026, 19:41 GMT-5". La zona va siempre visible para que no haya dudas. */
export function formatDate(iso: string, tz: string): string {
  const f = formatter(`show:${tz}`, () =>
    new Intl.DateTimeFormat('es', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: tz,
      timeZoneName: 'short',
    }),
  );
  return f.format(new Date(iso));
}

/** Día calendario (YYYY-MM-DD) de una fecha ISO en la zona indicada. */
export function dayIn(iso: string, tz: string): string {
  const f = formatter(`day:${tz}`, () =>
    new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz }),
  );
  return f.format(new Date(iso));
}

/** Nombre corto de la zona ("GMT-5", "UTC") para etiquetas. */
export function zoneLabel(tz: string, at = new Date()): string {
  const f = formatter(`zone:${tz}`, () => new Intl.DateTimeFormat('es', { timeZone: tz, timeZoneName: 'short' }));
  return f.formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? tz;
}
