'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { TZ_COOKIE, isTimeZone } from '@/lib/timezone';

const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Guarda la zona horaria del navegador en una cookie. Si el servidor renderizó con
 * otra (primera visita o cambio de zona), refresca para mostrar las fechas en hora local.
 */
export function TimeZoneSync({ serverTimeZone }: { serverTimeZone: string }) {
  const router = useRouter();
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!isTimeZone(tz) || tz === serverTimeZone) return;
    document.cookie = `${TZ_COOKIE}=${encodeURIComponent(tz)}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    router.refresh();
  }, [serverTimeZone, router]);
  return null;
}
