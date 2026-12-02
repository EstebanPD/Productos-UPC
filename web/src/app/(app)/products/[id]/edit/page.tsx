import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { ProductForm } from '@/components/ProductForm';
import { RoleNotice } from '@/components/RoleNotice';
import { getCategories, getProduct, getSessionUser } from '@/lib/api';
import { getTimeZone } from '@/lib/timezone-server';

export const metadata: Metadata = { title: 'Editar producto' };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, categories, product, timeZone] = await Promise.all([
    getSessionUser(),
    getCategories(),
    getProduct(id),
    getTimeZone(),
  ]);
  if (!product) notFound();
  // La API también rechaza la edición con 403; aquí se explica en lugar de redirigir en silencio.
  if (user.role !== 'admin') {
    return (
      <RoleNotice
        title="No puedes editar productos"
        message="Tu rol (manager) solo permite consultar el catálogo. Si necesitas cambiar este producto, pídeselo a un administrador."
        back={{ href: `/products/${product.id}`, label: 'Ver el producto' }}
      />
    );
  }
  return (
    <>
      <PageHeader
        title="Editar producto"
        lead={product.upcDescription ?? product.upcCode}
        back={{ href: `/products/${product.id}`, label: 'Volver al detalle' }}
      />
      <ProductForm categories={categories} product={product} username={user.username} timeZone={timeZone} />
    </>
  );
}
