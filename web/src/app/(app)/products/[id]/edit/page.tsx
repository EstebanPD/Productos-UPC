import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { ProductForm } from '@/components/ProductForm';
import { getCategories, getProduct, getSessionUser } from '@/lib/api';

export const metadata: Metadata = { title: 'Editar producto' };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, categories, product] = await Promise.all([getSessionUser(), getCategories(), getProduct(id)]);
  if (user.role !== 'admin') redirect(`/products/${id}`);
  if (!product) notFound();
  return (
    <>
      <PageHeader
        title="Editar producto"
        lead={product.upcDescription ?? product.upcCode}
        back={{ href: `/products/${product.id}`, label: 'Volver al detalle' }}
      />
      <ProductForm categories={categories} product={product} username={user.username} />
    </>
  );
}
