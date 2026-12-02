import type { Metadata } from 'next';
import { Barcode } from '@/components/Barcode';
import { LoginForm } from './LoginForm';
import styles from './login.module.css';

export const metadata: Metadata = { title: 'Iniciar sesión' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  const notice = reason === 'session' ? 'Tu sesión terminó. Vuelve a iniciar sesión para continuar.' : undefined;

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="login-title">
        <div className={styles.strip}>
          <Barcode upc="012345678905" height={40} className={styles.barcode} />
        </div>
        <div className={styles.body}>
          <h1 id="login-title" className={styles.title}>
            Catálogo UPC
          </h1>
          <p className={styles.lead}>Inicia sesión para consultar y administrar los productos.</p>
          <LoginForm notice={notice} />
        </div>
      </section>
    </main>
  );
}
