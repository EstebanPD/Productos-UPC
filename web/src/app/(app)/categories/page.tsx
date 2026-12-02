import type { Metadata } from 'next';
import { CategoryManager } from '@/components/CategoryManager';
import { PageHeader } from '@/components/PageHeader';
import { RoleNotice } from '@/components/RoleNotice';
import { getCategoryTree, getSessionUser } from '@/lib/api';

export const metadata: Metadata = { title: 'Categorías' };

export default async function CategoriesPage() {
  const user = await getSessionUser();
  if (user.role !== 'admin') {
    return (
      <RoleNotice
        title="No puedes administrar categorías"
        message="Tu rol (manager) solo permite consultar el catálogo. Si necesitas una categoría o subcategoría nueva, pídesela a un administrador."
        back={{ href: '/products', label: 'Ir al listado' }}
      />
    );
  }
  const tree = await getCategoryTree();
  return (
    <>
      <PageHeader
        title="Categorías"
        lead="Crea categorías principales y anida subcategorías. Se guardan en las mismas tablas que las del CSV, así que aparecen de inmediato al registrar, editar y filtrar productos."
        back={{ href: '/products', label: 'Volver al listado' }}
      />
      <CategoryManager tree={tree} />
    </>
  );
}
