'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './TopBar.module.css';

const LINKS = [
  { href: '/products', label: 'Productos' },
  { href: '/categories', label: 'Categorías' },
  { href: '/users', label: 'Usuarios' },
];

/** Secciones de administración (solo admin). Va a la izquierda, lejos de "Cerrar sesión". */
export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Secciones" className={styles.nav}>
      <ul>
        {LINKS.map((l) => {
          const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <li key={l.href}>
              <Link href={l.href} className={styles.navLink} aria-current={active ? 'page' : undefined}>
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
