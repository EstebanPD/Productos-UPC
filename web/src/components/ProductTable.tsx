'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { inRange, isDay, rangeError } from '@/lib/date-range';
import { formatUtc } from '@/lib/format';
import { formatDate, zoneLabel } from '@/lib/timezone';
import { SORT_COOKIE, SORT_OPTIONS, isSortKey, sortProducts, sortStateFor, toggleSort, type SortKey } from '@/lib/sort';
import type { Category, Product } from '@/lib/types';
import { DeleteProductButton } from './DeleteProductButton';
import styles from './ProductTable.module.css';

interface Props {
  products: Product[];
  categories: Category[];
  canEdit: boolean;
  highlightId?: number;
  initialSort: SortKey;
  timeZone: string;
}

const ONE_YEAR = 60 * 60 * 24 * 365;
const PAGE_SIZE = 25;

export function ProductTable({ products, categories, canEdit, highlightId, initialSort, timeZone }: Props) {
  const params = useSearchParams();
  const pathname = usePathname();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [category, setCategory] = useState(params.get('categoria') ?? '');
  const [subcategory, setSubcategory] = useState(params.get('subcategoria') ?? '');
  const [from, setFrom] = useState(isDay(params.get('desde')) ? params.get('desde')! : '');
  const [to, setTo] = useState(isDay(params.get('hasta')) ? params.get('hasta')! : '');
  const [sort, setSort] = useState<SortKey>(initialSort);
  const [page, setPage] = useState(1);
  // En celular los filtros empiezan plegados para que la lista se vea sin desplazarse.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const categoryName = useMemo(() => new Map(categories.map((c) => [c.code, c.name])), [categories]);

  // Solo las subcategorías de la categoría elegida.
  const subcategories = categories.find((c) => c.code === category)?.subcategories ?? [];
  const dateError = rangeError(from, to);
  const activeFilters = [query.trim(), category, subcategory, from || to].filter(Boolean).length;
  const hasFilters = activeFilters > 0;

  // Los filtros viven en la URL para poder compartir o recargar la vista.
  useEffect(() => {
    const next = new URLSearchParams();
    if (query.trim()) next.set('q', query.trim());
    if (category) next.set('categoria', category);
    if (subcategory) next.set('subcategoria', subcategory);
    if (from) next.set('desde', from);
    if (to) next.set('hasta', to);
    const qs = next.toString();
    window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname);
  }, [query, category, subcategory, from, to, pathname]);

  // El orden es una preferencia: se guarda en una cookie (1 año) que el servidor
  // lee al entrar, así la tabla ya llega ordenada y no "salta" al cargar.
  const changeSort = (value: SortKey) => {
    setSort(value);
    document.cookie = `${SORT_COOKIE}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = products.filter(
      (p) =>
        (!category || p.categoryCode === category) &&
        (!subcategory || p.subCategoryCode === subcategory) &&
        (!q || p.upcCode.includes(q) || (p.upcDescription ?? '').toLowerCase().includes(q)) &&
        (dateError !== null || inRange(p.updatedDate, from, to, timeZone)),
    );
    return sortProducts(filtered, sort);
  }, [products, query, category, subcategory, from, to, dateError, sort, timeZone]);

  // Cualquier cambio de filtros u orden vuelve a la primera página.
  useEffect(() => setPage(1), [query, category, subcategory, from, to, sort]);
  // Al volver de crear o editar, abrir la página donde quedó el producto resaltado.
  useEffect(() => {
    const index = highlightId ? rows.findIndex((p) => p.id === highlightId) : -1;
    if (index >= 0) setPage(Math.floor(index / PAGE_SIZE) + 1);
    // Solo al montar: después manda la navegación del usuario.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const firstIndex = (current - 1) * PAGE_SIZE;
  const visible = rows.slice(firstIndex, firstIndex + PAGE_SIZE);

  const clearFilters = () => {
    setQuery('');
    setCategory('');
    setSubcategory('');
    setFrom('');
    setTo('');
  };

  // Función (no componente) para que el botón no se vuelva a montar y conserve el foco.
  const sortHeader = (field: 'alta' | 'modificacion', label: string) => {
    const state = sortStateFor(sort, field);
    return (
      <th scope="col" aria-sort={state}>
        <button
          type="button"
          className={styles.sortButton}
          onClick={() => changeSort(toggleSort(sort, field))}
          title={`Ordenar por ${label.toLowerCase()}`}
        >
          {label}
          <span aria-hidden="true" className={styles.sortIcon} data-state={state}>
            {state === 'ascending' ? '↑' : state === 'descending' ? '↓' : '↕'}
          </span>
        </button>
      </th>
    );
  };

  return (
    <section aria-labelledby="listado">
      <h2 id="listado" className="visually-hidden">
        Listado de productos
      </h2>
      <div className={styles.toolbar}>
        <button
          type="button"
          className={`btn btn-secondary ${styles.filtersToggle}`}
          aria-expanded={filtersOpen}
          aria-controls="panel-filtros"
          onClick={() => setFiltersOpen((o) => !o)}
        >
          {filtersOpen ? 'Ocultar filtros' : 'Filtrar y ordenar'}
          {activeFilters > 0 && <span className={styles.badge}>{activeFilters}</span>}
        </button>
      </div>
      <div id="panel-filtros" className={styles.filters} data-open={filtersOpen}>
        <div className={`field ${styles.search}`}>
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
                {c.name ? `${c.code} · ${c.name}` : c.code}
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

        <fieldset className={styles.range}>
          <legend>Modificado entre (tu hora, {zoneLabel(timeZone)})</legend>
          <div className={styles.rangeInputs}>
            <div className="field">
              <label htmlFor="filtro-desde" className="visually-hidden">
                Modificado desde
              </label>
              <input
                id="filtro-desde"
                type="date"
                className="input"
                value={from}
                max={to || undefined}
                onChange={(e) => setFrom(e.target.value)}
                aria-invalid={Boolean(dateError)}
                aria-describedby={dateError ? 'filtro-fechas-error' : undefined}
              />
            </div>
            <span aria-hidden="true" className={styles.rangeSep}>
              a
            </span>
            <div className="field">
              <label htmlFor="filtro-hasta" className="visually-hidden">
                Modificado hasta
              </label>
              <input
                id="filtro-hasta"
                type="date"
                className="input"
                value={to}
                min={from || undefined}
                onChange={(e) => setTo(e.target.value)}
                aria-invalid={Boolean(dateError)}
                aria-describedby={dateError ? 'filtro-fechas-error' : undefined}
              />
            </div>
          </div>
          {dateError && (
            <span id="filtro-fechas-error" className="error" role="alert">
              {dateError}
            </span>
          )}
        </fieldset>

        <div className="field">
          <label htmlFor="orden">Ordenar por</label>
          <select
            id="orden"
            className="input"
            value={sort}
            onChange={(e) => isSortKey(e.target.value) && changeSort(e.target.value)}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.summary}>
          <p className={styles.count} aria-live="polite">
            {rows.length === products.length
              ? `${products.length} productos`
              : `${rows.length} de ${products.length} productos`}
          </p>
          {hasFilters && (
            <button type="button" className="btn btn-quiet" onClick={clearFilters}>
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      <div className={styles.scroller}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Producto</th>
              <th scope="col">Código UPC</th>
              <th scope="col">Categoría</th>
              <th scope="col">SubCategoría</th>
              {sortHeader('alta', 'Alta')}
              {sortHeader('modificacion', 'Modificación')}
              <th scope="col">
                <span className="visually-hidden">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={p.id} className={p.id === highlightId ? styles.highlight : undefined}>
                <td className={styles.name}>
                  <Link href={`/products/${p.id}`} title="Ver el detalle">
                    {p.upcDescription ?? <em className={styles.noName}>Sin descripción</em>}
                  </Link>
                </td>
                <td data-label="UPC">
                  <span className={`tabular ${styles.upc}`} translate="no">
                    {p.upcCode}
                  </span>
                </td>
                <td data-label="Categoría" translate="no">
                  <span className={styles.chip} title={categoryName.get(p.categoryCode) ?? undefined}>
                    {p.categoryCode}
                  </span>
                </td>
                <td data-label="SubCategoría" translate="no" className={styles.sub}>
                  {p.subCategoryCode}
                </td>
                <td className={styles.date} data-label="Alta">
                  <time dateTime={p.dateAdded} title={formatUtc(p.dateAdded)}>
                    {formatDate(p.dateAdded, timeZone)}
                  </time>
                </td>
                <td className={styles.date} data-label="Modificación">
                  <time dateTime={p.updatedDate} title={formatUtc(p.updatedDate)}>
                    {formatDate(p.updatedDate, timeZone)}
                  </time>
                </td>
                <td className={styles.actions}>
                  {canEdit ? (
                    <>
                      <Link
                        href={`/products/${p.id}/edit`}
                        className={styles.action}
                        aria-label={`Editar ${p.upcDescription ?? p.upcCode}`}
                      >
                        Editar
                      </Link>
                      <DeleteProductButton id={p.id} name={p.upcDescription ?? p.upcCode} variant="link" />
                    </>
                  ) : (
                    <Link href={`/products/${p.id}`} className={styles.action}>
                      Ver detalle
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className={styles.empty}>
            Ningún producto coincide con los filtros. Prueba con otro nombre o código, amplía el rango de fechas o
            usa &quot;Limpiar filtros&quot;.
          </p>
        )}
      </div>

      {rows.length > PAGE_SIZE && (
        <nav className={styles.pager} aria-label="Páginas del listado">
          <p className={styles.count}>
            Mostrando {firstIndex + 1}–{Math.min(firstIndex + PAGE_SIZE, rows.length)} de {rows.length}
          </p>
          <div className={styles.pages}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPage(current - 1)}
              disabled={current === 1}
            >
              Anterior
            </button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                className={`btn ${n === current ? 'btn-primary' : 'btn-secondary'} ${styles.pageNumber}`}
                aria-current={n === current ? 'page' : undefined}
                aria-label={`Página ${n}`}
                onClick={() => setPage(n)}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPage(current + 1)}
              disabled={current === pages}
            >
              Siguiente
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}
