'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  FolderTree,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ScanBarcode,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';
import type { SessionUser } from '@/lib/types';
import styles from './AppShell.module.css';

import { SIDEBAR_COOKIE } from '@/lib/sidebar';
const ONE_YEAR = 60 * 60 * 24 * 365;
const ROLE_LABEL = { admin: 'Administrador', manager: 'Solo consulta' } as const;

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const CATALOG: NavItem[] = [{ href: '/products', label: 'Productos', icon: Package }];
const ADMIN: NavItem[] = [
  { href: '/categories', label: 'Categorías', icon: FolderTree },
  { href: '/users', label: 'Usuarios', icon: Users },
];

interface Props {
  user: SessionUser;
  initialCollapsed: boolean;
  children: React.ReactNode;
}

/**
 * Estructura de la app: barra lateral colapsable en escritorio (la preferencia se
 * guarda en una cookie para que no "salte" al cargar) y cajón deslizable en celular.
 */
export function AppShell({ user, initialCollapsed, children }: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Al navegar en celular, el cajón se cierra.
  useEffect(() => setDrawerOpen(false), [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? 'collapsed' : 'expanded'}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  };

  const link = (item: NavItem) => {
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    const Icon = item.icon;
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          className={styles.navLink}
          aria-current={active ? 'page' : undefined}
          title={collapsed ? item.label : undefined}
        >
          <Icon aria-hidden="true" />
          <span className={styles.navLabel}>{item.label}</span>
        </Link>
      </li>
    );
  };

  const initial = user.username.charAt(0).toUpperCase();

  return (
    <div className={styles.shell} data-collapsed={collapsed} data-drawer={drawerOpen}>
      {/* Barra superior solo en celular */}
      <header className={styles.mobileBar}>
        <button
          type="button"
          className="btn btn-quiet btn-icon"
          aria-label="Abrir menú"
          aria-expanded={drawerOpen}
          aria-controls="barra-lateral"
          onClick={() => setDrawerOpen(true)}
        >
          <Menu aria-hidden="true" />
        </button>
        <Link href="/products" className={styles.brand}>
          <span className={styles.logo} aria-hidden="true">
            <ScanBarcode />
          </span>
          <span className={styles.brandText}>Catálogo UPC</span>
        </Link>
        <span className={styles.avatar} aria-hidden="true">
          {initial}
        </span>
      </header>

      <div className={styles.backdrop} onClick={() => setDrawerOpen(false)} aria-hidden="true" />

      <aside id="barra-lateral" className={styles.sidebar} aria-label="Navegación principal">
        <div className={styles.sideHead}>
          <Link href="/products" className={styles.brand} title={collapsed ? 'Catálogo UPC' : undefined}>
            <span className={styles.logo} aria-hidden="true">
              <ScanBarcode />
            </span>
            <span className={styles.brandText}>Catálogo UPC</span>
          </Link>
          <button
            type="button"
            className={`btn btn-quiet btn-icon ${styles.collapseBtn}`}
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expandir' : 'Contraer'}
          >
            {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`btn btn-quiet btn-icon ${styles.closeBtn}`}
            onClick={() => setDrawerOpen(false)}
            aria-label="Cerrar menú"
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <nav className={styles.nav} aria-label="Secciones">
          <p className={styles.navGroup}>Catálogo</p>
          <ul>{CATALOG.map(link)}</ul>
          {user.role === 'admin' && (
            <>
              <p className={styles.navGroup}>Administración</p>
              <ul>{ADMIN.map(link)}</ul>
            </>
          )}
        </nav>

        <div className={styles.userCard}>
          <span className={styles.avatar} aria-hidden="true">
            {initial}
          </span>
          <span className={styles.who}>
            <span className={styles.name} title={user.username}>
              {user.username}
            </span>
            <span className={styles.role}>{ROLE_LABEL[user.role]}</span>
          </span>
          <form action={logoutAction}>
            <button
              type="submit"
              className={`btn btn-quiet btn-icon ${styles.logout}`}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut aria-hidden="true" />
            </button>
          </form>
        </div>
      </aside>

      <main id="contenido" tabIndex={-1} className={styles.main}>
        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
}
