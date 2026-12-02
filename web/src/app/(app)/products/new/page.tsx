import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { ProductForm } from '@/components/ProductForm';
import { RoleNotice } from '@/components/RoleNotice';
import { getCategories, getSessionUser } from '@/lib/api';
import { getTimeZone } from '@/lib/timezone-server';

export const metadata: Metadata = { title: 'Nuevo producto' };

export default async function NewProductPage() {
  const [user, categories, timeZone] = await Promise.all([getSessionUser(), getCategories(), getTimeZone()]);
  if (user.role !== 'admin') {
    return (
      <RoleNotice
        title="No puedes crear productos"
        message="Tu rol (manager) solo permite consultar el catálogo. Si necesitas registrar un producto, pídeselo a un administrador."
        back={{ href: '/products', label: 'Ir al listado' }}
      />
    );
  }
  return (
    <>
      <PageHeader title="Nuevo producto" back={{ href: '/products', label: 'Volver al listado' }} />
      <ProductForm categories={categories} username={user.username} timeZone={timeZone} />
    </>
  );
}
