/**
 * Filtro por rango de fechas de modificación. Las fechas del catálogo están en
 * UTC y la tabla las muestra en UTC, así que el rango también se interpreta en UTC:
 * "desde" incluye el día completo desde las 00:00:00Z y "hasta" hasta las 23:59:59Z.
 */
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function isDay(value: string | null | undefined): value is string {
  return !!value && DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function inRange(iso: string, from: string, to: string): boolean {
  const t = Date.parse(iso);
  if (isDay(from) && t < Date.parse(`${from}T00:00:00Z`)) return false;
  if (isDay(to) && t > Date.parse(`${to}T23:59:59.999Z`)) return false;
  return true;
}

export function rangeError(from: string, to: string): string | null {
  if (isDay(from) && isDay(to) && from > to) return 'La fecha "desde" debe ser anterior o igual a "hasta".';
  return null;
}
