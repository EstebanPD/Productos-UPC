import { TopBar } from '@/components/TopBar';
import { getSessionUser } from '@/lib/api';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  return (
    <>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <TopBar user={user} />
      <main id="contenido" tabIndex={-1} style={{ maxWidth: 1200, margin: '0 auto', padding: '1.5rem 1rem 4rem' }}>
        {children}
      </main>
    </>
  );
}
