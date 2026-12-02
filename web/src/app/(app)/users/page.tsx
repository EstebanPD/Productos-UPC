import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { RoleNotice } from '@/components/RoleNotice';
import { UserManager } from '@/components/UserManager';
import { getManagers, getSessionUser } from '@/lib/api';
import { getTimeZone } from '@/lib/timezone-server';

export const metadata: Metadata = { title: 'Usuarios' };

export default async function UsersPage() {
  const user = await getSessionUser();
  if (user.role !== 'admin') {
    return (
      <RoleNotice
        title="No puedes administrar usuarios"
        message="Tu rol (manager) solo permite consultar el catálogo. Si necesitas un usuario nuevo o cambiar una contraseña, pídeselo a un administrador."
        back={{ href: '/products', label: 'Ir al listado' }}
      />
    );
  }
  const [users, timeZone] = await Promise.all([getManagers(), getTimeZone()]);
  return (
    <>
      <PageHeader
        title="Usuarios"
        lead="Crea y administra los usuarios con rol manager (solo consulta). Los administradores no se gestionan desde aquí."
      />
      <UserManager users={users} timeZone={timeZone} />
    </>
  );
}
