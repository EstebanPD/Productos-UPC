'use client';

import Link from 'next/link';
import { startTransition, useActionState, useEffect, useState } from 'react';
import { CircleAlert, ClipboardList, FolderTree, Hash, Save } from 'lucide-react';
import { saveProductAction, type ProductFormState } from '@/app/actions/products';
import { formatDate } from '@/lib/timezone';
import type { Category, FieldErrors, Product } from '@/lib/types';
import { Barcode } from './Barcode';
import styles from './ProductForm.module.css';

interface Props {
  categories: Category[];
  product?: Product;
  username: string;
  timeZone: string;
}

const UPC = /^\d{12}$/;

function validateField(name: string, value: string): string | undefined {
  if (name === 'upcCode') {
    if (!value) return 'El código UPC es obligatorio.';
    if (!UPC.test(value)) return 'El código UPC debe tener 12 dígitos.';
  }
  if (name === 'categoryCode' && !value) return 'Elige una categoría.';
  if (name === 'subCategoryCode' && !value) return 'Elige una subcategoría.';
  return undefined;
}

export function ProductForm({ categories, product, username, timeZone }: Props) {
  const action = saveProductAction.bind(null, product?.id ?? null);
  const [state, formAction, pending] = useActionState<ProductFormState, FormData>(action, {});

  const [values, setValues] = useState({
    upcCode: product?.upcCode ?? '',
    upcDescription: product?.upcDescription ?? '',
    categoryCode: product?.categoryCode ?? '',
    subCategoryCode: product?.subCategoryCode ?? '',
  });
  const [touched, setTouched] = useState<FieldErrors>({});
  const [localErrors, setLocalErrors] = useState<FieldErrors>({});

  const subcategories = categories.find((c) => c.code === values.categoryCode)?.subcategories ?? [];

  const set = (name: keyof typeof values, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (touched[name]) setLocalErrors((e) => ({ ...e, [name]: validateField(name, value) }));
  };

  const blur = (name: keyof typeof values) => {
    setTouched((t) => ({ ...t, [name]: 'yes' }));
    setLocalErrors((e) => ({ ...e, [name]: validateField(name, values[name]) }));
  };

  // El error del servidor manda hasta que el usuario vuelve a tocar el campo.
  const errorFor = (name: keyof typeof values) => localErrors[name] ?? state.fieldErrors?.[name];

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const errors: FieldErrors = {};
    for (const [k, v] of Object.entries(values)) errors[k] = validateField(k, v);
    setLocalErrors(errors);
    setTouched({ upcCode: 'yes', categoryCode: 'yes', subCategoryCode: 'yes' });
    const first = Object.entries(errors).find(([, msg]) => msg)?.[0];
    e.preventDefault();
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    // Se envía a mano: con <form action>, React reinicia el formulario al terminar
    // y los selectores quedarían vacíos tras un error del servidor.
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  const initial = {
    upcCode: product?.upcCode ?? '',
    upcDescription: product?.upcDescription ?? '',
    categoryCode: product?.categoryCode ?? '',
    subCategoryCode: product?.subCategoryCode ?? '',
  };
  const dirty = (Object.keys(initial) as (keyof typeof initial)[]).some((k) => initial[k] !== values[k]);

  // Avisa antes de salir de la página con cambios sin guardar.
  useEffect(() => {
    if (!dirty || pending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, pending]);

  const err = (name: keyof typeof values) =>
    errorFor(name) ? (
      <span id={`${name}-error`} className="error">
        <CircleAlert aria-hidden="true" size={13} />
        {errorFor(name)}
      </span>
    ) : null;

  // La <legend> va como primer hijo del fieldset (nombre accesible); el título visible se dibuja en la columna lateral.
  const section = (icon: React.ReactNode, title: string, description: string) => (
    <>
      <legend className="visually-hidden">{title}</legend>
      <div className={styles.aside}>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
        <p className={styles.legend} aria-hidden="true">
          {title}
        </p>
        <p className={styles.description}>{description}</p>
      </div>
    </>
  );

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className={styles.form}>
      {state.message && (
        <div className="notice notice-error" role="alert">
          <CircleAlert aria-hidden="true" />
          <p>{state.message}</p>
        </div>
      )}

      <fieldset className={styles.group}>
        {section(<Hash />, 'Identificación', 'El código que identifica al producto en el anaquel y su nombre visible.')}
        <div className={styles.fields}>
          <div className="field">
            <label htmlFor="upcCode">Código UPC</label>
            <input
              id="upcCode"
              name="upcCode"
              className="input mono"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              placeholder="012345678905…"
              value={values.upcCode}
              onChange={(e) => {
                set('upcCode', e.target.value.replace(/\D/g, ''));
                setLocalErrors((er) => ({ ...er, upcCode: undefined }));
              }}
              onBlur={() => blur('upcCode')}
              aria-invalid={Boolean(errorFor('upcCode'))}
              aria-describedby="upcCode-hint upcCode-error"
              required
            />
            <span id="upcCode-hint" className="hint">
              12 dígitos, incluidos los ceros iniciales. Debe ser único en el catálogo.{' '}
              <span className={styles.counter}>{values.upcCode.length}/12</span>
            </span>
            {err('upcCode')}
          </div>

          <div className={styles.preview} data-ready={UPC.test(values.upcCode)} aria-hidden="true">
            {UPC.test(values.upcCode) ? (
              <Barcode upc={values.upcCode} height={36} className={styles.barcode} />
            ) : (
              <span className={styles.previewEmpty}>La vista previa del código de barras aparece al completar los 12 dígitos</span>
            )}
          </div>

          <div className="field">
            <label htmlFor="upcDescription">
              Descripción <span className={styles.optional}>opcional</span>
            </label>
            <input
              id="upcDescription"
              name="upcDescription"
              className="input"
              autoComplete="off"
              maxLength={200}
              placeholder="Leche Entera 1L…"
              value={values.upcDescription}
              onChange={(e) => set('upcDescription', e.target.value)}
              aria-invalid={Boolean(errorFor('upcDescription'))}
              aria-describedby="upcDescription-error"
            />
            {err('upcDescription')}
          </div>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        {section(<FolderTree />, 'Clasificación', 'Dónde se agrupa el producto para filtrarlo y reportarlo.')}
        <div className={`${styles.fields} ${styles.row}`}>
          <div className="field">
            <label htmlFor="categoryCode">Categoría</label>
            <select
              id="categoryCode"
              name="categoryCode"
              className="input"
              value={values.categoryCode}
              onChange={(e) => {
                // Al cambiar la categoría se limpia la subcategoría.
                setValues((v) => ({ ...v, categoryCode: e.target.value, subCategoryCode: '' }));
                setLocalErrors((er) => ({ ...er, categoryCode: validateField('categoryCode', e.target.value) }));
              }}
              onBlur={() => blur('categoryCode')}
              aria-invalid={Boolean(errorFor('categoryCode'))}
              aria-describedby="categoryCode-error"
              required
            >
              <option value="">Elige una categoría</option>
              {categories.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name ? `${c.code} · ${c.name}` : c.code}
                </option>
              ))}
            </select>
            {err('categoryCode')}
          </div>

          <div className="field">
            <label htmlFor="subCategoryCode">SubCategoría</label>
            <select
              id="subCategoryCode"
              name="subCategoryCode"
              className="input"
              value={values.subCategoryCode}
              onChange={(e) => set('subCategoryCode', e.target.value)}
              onBlur={() => blur('subCategoryCode')}
              disabled={!values.categoryCode}
              aria-invalid={Boolean(errorFor('subCategoryCode'))}
              aria-describedby="subCategoryCode-hint subCategoryCode-error"
              required
            >
              <option value="">{values.categoryCode ? 'Elige una subcategoría' : 'Primero elige la categoría'}</option>
              {subcategories.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span id="subCategoryCode-hint" className="hint">
              Solo aparecen las subcategorías de la categoría elegida.
            </span>
            {err('subCategoryCode')}
          </div>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        {section(
          <ClipboardList />,
          'Registro de cambios',
          'Se completan automáticamente al guardar, con tu usuario y la hora del servidor (se guarda en UTC y aquí se muestra en tu hora local).',
        )}
        <dl className={`${styles.fields} ${styles.audit}`}>
          <div>
            <dt>Fecha de alta</dt>
            <dd>{product ? formatDate(product.dateAdded, timeZone) : <span className={styles.pending}>Se registra al guardar</span>}</dd>
          </div>
          <div>
            <dt>Dado de alta por</dt>
            <dd>{product?.addedBy ?? username}</dd>
          </div>
          <div>
            <dt>Última modificación</dt>
            <dd>
              {product ? (
                <>
                  {formatDate(product.updatedDate, timeZone)}{' '}
                  <span className={styles.pending}>(se actualiza al guardar)</span>
                </>
              ) : (
                <span className={styles.pending}>Se registra al guardar</span>
              )}
            </dd>
          </div>
          <div>
            <dt>Modificado por</dt>
            <dd>{username}</dd>
          </div>
        </dl>
      </fieldset>

      <div className={styles.actions}>
        <p className={styles.status}>{dirty ? 'Tienes cambios sin guardar' : product ? 'Sin cambios' : ''}</p>
        <Link href={product ? `/products/${product.id}` : '/products'} className="btn btn-secondary">
          Cancelar
        </Link>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          <Save aria-hidden="true" />
          {pending ? 'Guardando…' : product ? 'Guardar cambios' : 'Crear producto'}
        </button>
      </div>
    </form>
  );
}
