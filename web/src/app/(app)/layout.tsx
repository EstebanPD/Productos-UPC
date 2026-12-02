import { TimeZoneSync } from '@/components/TimeZoneSync';
import { TopBar } from '@/components/TopBar';
import { getSessionUser } from '@/lib/api';
import { getTimeZone } from '@/lib/timezone-server';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [user, timeZone] = await Promise.all([getSessionUser(), getTimeZone()]);
  return (
    <>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <TimeZoneSync serverTimeZone={timeZone} />
      <TopBar user={user} />
      <main id="contenido" tabIndex={-1} style={{ maxWidth: 1200, margin: '0 auto', padding: '1.5rem 1rem 4rem' }}>
        {children}
      </main>
    </>
  );
}
