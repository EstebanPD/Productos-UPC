import 'server-only';
import { cookies } from 'next/headers';
import { DEFAULT_TZ, TZ_COOKIE, isTimeZone } from './timezone';

/** Zona del navegador guardada en la cookie, validada; UTC si no hay o no es válida. */
export async function getTimeZone(): Promise<string> {
  const value = (await cookies()).get(TZ_COOKIE)?.value;
  const decoded = value ? decodeURIComponent(value) : undefined;
  return isTimeZone(decoded) ? decoded : DEFAULT_TZ;
}
