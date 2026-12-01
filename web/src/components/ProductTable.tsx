'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { formatUtc } from '@/lib/format';
import { DeleteProductButton } from './DeleteProductButton';
import type { Category, Product } from '@/lib/types';
import styles from './ProductTable.module.css';

interface Props {
  products: Product[];
  categories: Category[];
  canEdit: boolean;
  highlightId?: number;
}

export function ProductTable({ products, categories, canEdit, highlightId }: Props) {
  const params = useSearchParams();
  const pathname = usePathname();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [category, setCategory] = useState(params.get('categoria') ?? '');
  const [subcategory, setSubcategory] = useState(params.get('subcategoria') ?? '');

  // Solo las subcategorías de la categoría elegida.
  const subcategories = categories.find((c) => c.code === category)?.subcategories ?? [];

  // Los filtros viven en la URL para poder compartir o recargar la vista.
  useEffect(() => {
    const next = new URLSearchParams();
    if (query.trim()) next.set('q', query.trim());
    if (category) next.set('categoria', category);
    if (subcategory) next.set('subcategoria', subcategory);
    const qs = next.toString();
    window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname);
  }, [query, category, subcategory, pathname]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!category || p.categoryCode === category) &&
        (!subcategory || p.subCategoryCode === subcategory) &&
        (!q || p.upcCode.includes(q) || (p.upcDescription ?? '').toLowerCase().includes(q)),
    );
  }, [products, query, category, subcategory]);

  return (
    <section aria-labelledby="listado">
      <h2 id="listado" className="visually-hidden">
        Listado de productos
      </h2>
      <div className={styles.filters}>
        <div className="field">
          <label htmlFor="buscar">Buscar</label>
          <input
            id="buscar"
            type="search"
            className="input"
            placeholder="Nombre o código UPC…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="filtro-categoria">Categoría</label>
          <select
            id="filtro-categoria"
            className="input"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              // La subcategoría anterior ya no aplica a la nueva categoría.
              setSubcategory('');
            }}
          >
            <option value="">Todas</option>
            {categories.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filtro-subcategoria">SubCategoría</label>
          <select
            id="filtro-subcategoria"
            className="input"
            value={subcategory}
            onChange={(e) => setSubcategory(e.target.value)}
            disabled={!category}
            aria-describedby={category ? undefined : 'filtro-subcategoria-hint'}
          >
            <option value="">{category ? 'Todas' : 'Elige una categoría'}</option>
            {subcategories.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {!category && (
            <span id="filtro-subcategoria-hint" className="visually-hidden">
              Primero elige una categoría para filtrar por subcategoría.
            </span>
          )}
        </div>
        <p className={styles.count} aria-live="polite">
          {rows.length === products.length
            ? `${products.length} productos`
            : `${rows.length} de ${products.length} productos`}
        </p>
      </div>

      <div className={styles.scroller}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Producto</th>
              <th scope="col">Código UPC</th>
              <th scope="col">Categoría</th>
              <th scope="col">SubCategoría</th>
              <th scope="col">Alta</th>
              <th scope="col">Modificación</th>
              <th scope="col">
                <span className="visually-hidden">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className={p.id === highlightId ? styles.highlight : undefined}>
                <td className={styles.name}>
                  <Link href={`/products/${p.id}`}>
                    {p.upcDescription ?? <em className={styles.noName}>Sin descripción</em>}
                  </Link>
                </td>
                <td>
                  <span className={`tabular ${styles.upc}`} translate="no">
                    {p.upcCode}
                  </span>
                </td>
                <td translate="no">{p.categoryCode}</td>
                <td translate="no">{p.subCategoryCode}</td>
                <td className={styles.date}>
                  <time dateTime={p.dateAdded}>{formatUtc(p.dateAdded)}</time>
                </td>
                <td className={styles.date}>
                  <time dateTime={p.updatedDate}>{formatUtc(p.updatedDate)}</time>
                </td>
                <td className={styles.actions}>
                  <Link href={`/products/${p.id}`}>Ver</Link>
                  {canEdit && <Link href={`/products/${p.id}/edit`}>Editar</Link>}
                  {canEdit && (
                    <DeleteProductButton id={p.id} name={p.upcDescription ?? p.upcCode} variant="link" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className={styles.empty}>
            Ningún producto coincide con la búsqueda. Prueba con otro nombre o código, o quita los filtros de
            categoría y subcategoría.
          </p>
        )}
      </div>
    </section>
  );
}
