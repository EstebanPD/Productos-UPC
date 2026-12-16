import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronRight, FileSpreadsheet, FolderTree, Hash, History, Pencil, Plus } from 'lucide-react';
import { Barcode } from '@/components/Barcode';
import { DeleteProductButton } from '@/components/DeleteProductButton';
import { getProduct, getSessionUser } from '@/lib/api';
import { formatUtc } from '@/lib/format';
import { formatDate } from '@/lib/timezone';
import { getTimeZone } from '@/lib/timezone-server';
import { toneFor } from '@/lib/tone';
import styles from './detail.module.css';

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return { title: product?.upcDescription ?? 'Producto' };
}

export default async function ProductDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const [user, product, timeZone] = await Promise.all([getSessionUser(), getProduct(id), getTimeZone()]);
  if (!product) notFound();
  const canEdit = user.role === 'admin';
  const tone = toneFor(product.categoryCode);

  return (
    <>
      <Link href="/products" className={styles.back}>
        <ArrowLeft aria-hidden="true" />
        Volver al listado
      </Link>

      <article className={styles.hero}>
        <div className={styles.heroMain}>
          <p className={styles.path} translate="no">
            <span className="badge" data-tone={tone}>
              {product.categoryCode}
            </span>
            <ChevronRight aria-hidden="true" />
            <span className={styles.pathSub}>{product.subCategoryCode}</span>
          </p>
          <h1 className={styles.title}>{product.upcDescription ?? 'Sin descripción'}</h1>
          <p className={styles.code} translate="no">
            <span className={styles.codeLabel}>UPC</span>
            <span className="mono">{product.upcCode}</span>
          </p>
          {canEdit && (
            <div className={styles.actions}>
              <Link href={`/products/${product.id}/edit`} className="btn btn-primary">
                <Pencil aria-hidden="true" />
                Editar producto
              </Link>
              <DeleteProductButton id={product.id} name={product.upcDescription ?? product.upcCode} />
            </div>
          )}
        </div>
        <div className={styles.label}>
          <Barcode upc={product.upcCode} height={48} className={styles.barcode} />
        </div>
      </article>

      <h2 className="visually-hidden">Información del producto</h2>
      <div className={styles.bento}>
        <section className={styles.card} aria-labelledby="ident">
          <header className={styles.cardHead}>
            <span className={styles.cardIcon} aria-hidden="true">
              <Hash />
            </span>
            <h3 id="ident">Identificación</h3>
          </header>
          <dl className={styles.list}>
            <div>
              <dt>Id</dt>
              <dd className="mono">{product.id}</dd>
            </div>
            <div>
              <dt>Código UPC</dt>
              <dd className="mono">{product.upcCode}</dd>
            </div>
            <div>
              <dt>Id en el CSV de origen</dt>
              <dd>
                {product.sourceId !== null ? (
                  <span className={styles.inline}>
                    <FileSpreadsheet aria-hidden="true" />
                    <span className="mono">{product.sourceId}</span>
                  </span>
                ) : (
                  <span className="badge" data-tone="indigo">
                    Creado desde la aplicación
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section className={styles.card} aria-labelledby="clasif">
          <header className={styles.cardHead}>
            <span className={styles.cardIcon} aria-hidden="true">
              <FolderTree />
            </span>
            <h3 id="clasif">Clasificación</h3>
          </header>
          <dl className={styles.list}>
            <div>
              <dt>Categoría</dt>
              <dd translate="no">
                <span className="badge" data-tone={tone}>
                  {product.categoryCode}
                </span>
              </dd>
            </div>
            <div>
              <dt>SubCategoría</dt>
              <dd className="mono" translate="no">
                {product.subCategoryCode}
              </dd>
            </div>
          </dl>
        </section>

        <section className={`${styles.card} ${styles.wide}`} aria-labelledby="actividad">
          <header className={styles.cardHead}>
            <span className={styles.cardIcon} aria-hidden="true">
              <History />
            </span>
            <h3 id="actividad">Actividad</h3>
          </header>
          <ol className={styles.timeline}>
            <li>
              <span className={styles.dot} data-kind="edit" aria-hidden="true">
                <Pencil />
              </span>
              <div>
                <p className={styles.event}>
                  Última modificación por <strong>{product.modifiedBy}</strong>
                </p>
                <time dateTime={product.updatedDate} title={formatUtc(product.updatedDate)} className={styles.when}>
                  {formatDate(product.updatedDate, timeZone)}
                </time>
              </div>
            </li>
            <li>
              <span className={styles.dot} aria-hidden="true">
                <Plus />
              </span>
              <div>
                <p className={styles.event}>
                  Dado de alta por <strong>{product.addedBy}</strong>
                </p>
                <time dateTime={product.dateAdded} title={formatUtc(product.dateAdded)} className={styles.when}>
                  {formatDate(product.dateAdded, timeZone)}
                </time>
              </div>
            </li>
          </ol>
        </section>
      </div>
    </>
  );
}
