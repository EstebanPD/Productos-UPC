import { cookies } from 'next/headers';
import { AppShell } from '@/components/AppShell';
import { SIDEBAR_COOKIE } from '@/lib/sidebar';
import { TimeZoneSync } from '@/components/TimeZoneSync';
import { getSessionUser } from '@/lib/api';
import { getTimeZone } from '@/lib/timezone-server';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [user, timeZone, jar] = await Promise.all([getSessionUser(), getTimeZone(), cookies()]);
  const collapsed = jar.get(SIDEBAR_COOKIE)?.value === 'collapsed';
  return (
    <>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <TimeZoneSync serverTimeZone={timeZone} />
      <AppShell user={user} initialCollapsed={collapsed}>
        {children}
      </AppShell>
    </>
  );
}
