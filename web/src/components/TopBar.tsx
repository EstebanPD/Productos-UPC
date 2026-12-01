import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth';
import type { SessionUser } from '@/lib/types';
import styles from './TopBar.module.css';

const ROLE_LABEL = { admin: 'Administrador', manager: 'Consulta' } as const;

export function TopBar({ user }: { user: SessionUser }) {
  return (
    <header className={styles.bar}>
      <div className={styles.inner}>
        <Link href="/products" className={styles.brand}>
          <span className={styles.mark} aria-hidden="true" />
          Catálogo UPC
        </Link>
        <div className={styles.user}>
          <span className={styles.who}>
            <span className={styles.name}>{user.username}</span>
            <span className={styles.role}>{ROLE_LABEL[user.role]}</span>
          </span>
          <form action={logoutAction}>
            <button type="submit" className={styles.logout}>
              Cerrar sesión
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
