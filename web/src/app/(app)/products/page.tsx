import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { Suspense } from 'react';
import { Flash } from '@/components/Flash';
import { PageHeader } from '@/components/PageHeader';
import { ProductTable } from '@/components/ProductTable';
import { StatTiles } from '@/components/StatTiles';
import { getCategories, getProducts, getSessionUser } from '@/lib/api';
import { DEFAULT_SORT, SORT_COOKIE, isSortKey } from '@/lib/sort';
import { getTimeZone } from '@/lib/timezone-server';

export const metadata: Metadata = { title: 'Productos' };

type Search = Promise<{ creado?: string; actualizado?: string; eliminado?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  const [user, products, categories, params, timeZone] = await Promise.all([
    getSessionUser(),
    getProducts(),
    getCategories(),
    searchParams,
    getTimeZone(),
  ]);
  const canEdit = user.role === 'admin';
  const savedSort = (await cookies()).get(SORT_COOKIE)?.value;
  const initialSort = isSortKey(savedSort) ? savedSort : DEFAULT_SORT;

  const flash = params.creado
    ? 'Producto creado. Aparece resaltado en el listado.'
    : params.actualizado
      ? 'Cambios guardados. El producto aparece resaltado en el listado.'
      : params.eliminado
        ? 'Producto eliminado del catálogo.'
        : null;
  const highlightId = Number(params.creado ?? params.actualizado) || undefined;
  const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const stats = [
    { label: 'Productos', value: products.length },
    { label: 'Categorías', value: categories.length },
    { label: 'SubCategorías', value: categories.reduce((n, c) => n + c.subcategories.length, 0) },
    {
      label: 'Modificados',
      value: products.filter((p) => Date.parse(p.updatedDate) >= monthAgo).length,
      hint: 'en los últimos 30 días',
    },
  ];

  return (
    <>
      <PageHeader
        title="Productos"
        lead={
          canEdit
            ? 'Consulta, registra y mantén al día los productos del catálogo.'
            : 'Consulta los productos del catálogo. Tu rol es de solo lectura.'
        }
        actions={
          canEdit && (
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link href="/categories" className="btn btn-secondary">
                Administrar categorías
              </Link>
              <Link href="/products/new" className="btn btn-primary">
                Nuevo producto
              </Link>
            </div>
          )
        }
      />
      {flash && <Flash message={flash} />}
      <StatTiles stats={stats} />
      <Suspense>
        <ProductTable
          products={products}
          categories={categories}
          canEdit={canEdit}
          highlightId={highlightId}
          initialSort={initialSort}
          timeZone={timeZone}
        />
      </Suspense>
    </>
  );
}
