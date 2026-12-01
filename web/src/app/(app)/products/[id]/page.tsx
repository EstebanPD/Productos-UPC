import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Barcode } from '@/components/Barcode';
import { DeleteProductButton } from '@/components/DeleteProductButton';
import { getProduct, getSessionUser } from '@/lib/api';
import { formatUtc } from '@/lib/format';
import styles from './detail.module.css';

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return { title: product?.upcDescription ?? 'Producto' };
}

export default async function ProductDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const [user, product] = await Promise.all([getSessionUser(), getProduct(id)]);
  if (!product) notFound();
  const canEdit = user.role === 'admin';

  return (
    <>
      <Link href="/products" className={styles.back}>
        Volver al listado
      </Link>

      <article className={styles.label}>
        <div className={styles.labelMain}>
          <p className={styles.path} translate="no">
            {product.categoryCode} / {product.subCategoryCode}
          </p>
          <h1 className={styles.title}>{product.upcDescription ?? 'Sin descripción'}</h1>
          <p className={`tabular ${styles.code}`} translate="no">
            UPC {product.upcCode}
          </p>
        </div>
        <Barcode upc={product.upcCode} height={48} className={styles.barcode} />
      </article>

      <section className={styles.panel} aria-labelledby="info">
        <h2 id="info" className={styles.panelTitle}>
          Información del producto
        </h2>
        <dl className={styles.grid}>
          <div>
            <dt>Id</dt>
            <dd className="tabular">{product.id}</dd>
          </div>
          <div>
            <dt>Código UPC</dt>
            <dd className="tabular">{product.upcCode}</dd>
          </div>
          <div>
            <dt>Categoría</dt>
            <dd>{product.categoryCode}</dd>
          </div>
          <div>
            <dt>SubCategoría</dt>
            <dd>{product.subCategoryCode}</dd>
          </div>
          <div>
            <dt>Fecha de alta</dt>
            <dd>
              <time dateTime={product.dateAdded}>{formatUtc(product.dateAdded)}</time>
            </dd>
          </div>
          <div>
            <dt>Dado de alta por</dt>
            <dd>{product.addedBy}</dd>
          </div>
          <div>
            <dt>Última modificación</dt>
            <dd>
              <time dateTime={product.updatedDate}>{formatUtc(product.updatedDate)}</time>
            </dd>
          </div>
          <div>
            <dt>Modificado por</dt>
            <dd>{product.modifiedBy}</dd>
          </div>
          <div>
            <dt>Id en el CSV de origen</dt>
            <dd className="tabular">{product.sourceId ?? 'Creado desde la aplicación'}</dd>
          </div>
        </dl>
      </section>

      {canEdit && (
        <div className={styles.actions}>
          <Link href={`/products/${product.id}/edit`} className="btn btn-primary">
            Editar producto
          </Link>
          <DeleteProductButton id={product.id} name={product.upcDescription ?? product.upcCode} />
        </div>
      )}
    </>
  );
}
