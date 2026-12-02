'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { rememberBrowserTimeZone } from '@/lib/timezone';

/**
 * Respaldo del login (que ya guarda la zona): si el servidor renderizó con otra
 * zona, por ejemplo porque el usuario viajó o borró la cookie, la guarda y
 * refresca para mostrar las fechas en hora local.
 */
export function TimeZoneSync({ serverTimeZone }: { serverTimeZone: string }) {
  const router = useRouter();
  useEffect(() => {
    const browser = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (browser === serverTimeZone) return;
    if (rememberBrowserTimeZone()) router.refresh();
  }, [serverTimeZone, router]);
  return null;
}
