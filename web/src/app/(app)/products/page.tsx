import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { FolderTree, Plus } from 'lucide-react';
import { Suspense } from 'react';
import { Flash } from '@/components/Flash';
import { PageHeader } from '@/components/PageHeader';
import { ProductTable } from '@/components/ProductTable';
import { StatTiles } from '@/components/StatTiles';
import { getCategories, getProducts, getSessionUser } from '@/lib/api';
import { DEFAULT_SORT, SORT_COOKIE, isSortKey } from '@/lib/sort';
import { getTimeZone } from '@/lib/timezone-server';

export const metadata: Metadata = { title: 'Productos' };

type Search = Promise<{ created?: string; updated?: string; deleted?: string }>;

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

  const flash = params.created
    ? 'Producto creado. Aparece resaltado en el listado.'
    : params.updated
      ? 'Cambios guardados. El producto aparece resaltado en el listado.'
      : params.deleted
        ? 'Producto eliminado del catálogo.'
        : null;
  const highlightId = Number(params.created ?? params.updated) || undefined;
  const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const countByCategory = new Map<string, number>();
  for (const p of products) countByCategory.set(p.categoryCode, (countByCategory.get(p.categoryCode) ?? 0) + 1);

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
            <>
              <Link href="/categories" className="btn btn-secondary">
                <FolderTree aria-hidden="true" />
                Administrar categorías
              </Link>
              <Link href="/products/new" className="btn btn-primary">
                <Plus aria-hidden="true" />
                Nuevo producto
              </Link>
            </>
          )
        }
      />
      {flash && <Flash message={flash} />}
      <StatTiles
        total={products.length}
        categories={categories.map((c) => ({ code: c.code, name: c.name, count: countByCategory.get(c.code) ?? 0 }))}
        subcategoryCount={categories.reduce((n, c) => n + c.subcategories.length, 0)}
        recentCount={products.filter((p) => Date.parse(p.updatedDate) >= monthAgo).length}
      />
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
