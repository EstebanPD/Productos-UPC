import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { ProductForm } from '@/components/ProductForm';
import { getCategories, getSessionUser } from '@/lib/api';

export const metadata: Metadata = { title: 'Nuevo producto' };

export default async function NewProductPage() {
  const [user, categories] = await Promise.all([getSessionUser(), getCategories()]);
  if (user.role !== 'admin') redirect('/products');
  return (
    <>
      <PageHeader title="Nuevo producto" back={{ href: '/products', label: 'Volver al listado' }} />
      <ProductForm categories={categories} username={user.username} />
    </>
  );
}
