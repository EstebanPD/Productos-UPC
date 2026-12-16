import type { Metadata } from 'next';
import { ScanBarcode } from 'lucide-react';
import { Barcode } from '@/components/Barcode';
import { LoginForm } from './LoginForm';
import styles from './login.module.css';

export const metadata: Metadata = { title: 'Iniciar sesión' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  const notice = reason === 'session' ? 'Tu sesión terminó. Vuelve a iniciar sesión para continuar.' : undefined;

  return (
    <main className={styles.page}>
      <div className={styles.glow} aria-hidden="true" />
      <section className={styles.card} aria-labelledby="login-title">
        <div className={styles.head}>
          <span className={styles.logo} aria-hidden="true">
            <ScanBarcode />
          </span>
          <h1 id="login-title" className={styles.title}>
            Catálogo UPC
          </h1>
          <p className={styles.lead}>Inicia sesión para consultar y administrar los productos.</p>
        </div>
        <LoginForm notice={notice} />
      </section>
      <footer className={styles.footer} aria-hidden="true">
        <Barcode upc="012345678905" height={28} className={styles.barcode} />
      </footer>
    </main>
  );
}
