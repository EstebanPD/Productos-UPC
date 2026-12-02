import { dayIn } from './timezone';

/**
 * Filtro por rango de fechas de modificación. Las fechas llegan en UTC, pero el
 * rango se interpreta en la zona horaria del usuario (la misma con la que se
 * muestran): "desde" y "hasta" son días calendario completos en esa zona.
 */
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function isDay(value: string | null | undefined): value is string {
  return !!value && DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function inRange(iso: string, from: string, to: string, tz: string): boolean {
  const day = dayIn(iso, tz);
  if (isDay(from) && day < from) return false;
  if (isDay(to) && day > to) return false;
  return true;
}

export function rangeError(from: string, to: string): string | null {
  if (isDay(from) && isDay(to) && from > to) return 'La fecha "desde" debe ser anterior o igual a "hasta".';
  return null;
}
