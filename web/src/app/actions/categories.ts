'use server';

import { revalidatePath } from 'next/cache';
import { ApiError, apiFetch } from '@/lib/api';
import type { FieldErrors } from '@/lib/types';

export interface CatalogFormState {
  ok?: string;
  message?: string;
  fieldErrors?: FieldErrors;
}

const CATEGORY_CODE = /^[A-Z0-9]{1,20}$/;
const SUFFIX = /^[A-Z0-9]+$/;

const text = (formData: FormData, key: string) =>
  String(formData.get(key) ?? '')
    .trim()
    .replace(/\s+/g, ' ');

function validateName(name: string, errors: FieldErrors) {
  if (!name) errors.name = 'Escribe un nombre.';
  else if (name.length > 80) errors.name = 'Máximo 80 caracteres.';
}

function fromApiError(err: ApiError): CatalogFormState {
  if (err.status === 403) return { message: 'Tu rol no permite administrar categorías.' };
  if (err.status >= 500) {
    return {
      message: `La API no pudo guardar el cambio. Código para soporte: ${err.body.errorId ?? 'sin código'}.`,
    };
  }
  const fieldErrors: FieldErrors = {};
  for (const e of err.body.errors ?? []) fieldErrors[e.field] = e.messages[0];
  return { message: err.body.message, fieldErrors };
}

/** Llama a la API y refresca las pantallas que muestran categorías. */
async function send(path: string, init: RequestInit, ok: string): Promise<CatalogFormState> {
  try {
    await apiFetch<unknown>(path, init);
  } catch (err) {
    if (err instanceof ApiError) return fromApiError(err);
    throw err;
  }
  revalidatePath('/categories');
  revalidatePath('/products', 'layout');
  return { ok };
}

export async function createCategoryAction(
  _: CatalogFormState,
  formData: FormData,
): Promise<CatalogFormState> {
  const code = text(formData, 'code').toUpperCase();
  const name = text(formData, 'name');
  const fieldErrors: FieldErrors = {};
  if (!code) fieldErrors.code = 'Escribe un código.';
  else if (!CATEGORY_CODE.test(code))
    fieldErrors.code = 'Solo letras sin tildes y números, sin espacios (máximo 20).';
  validateName(name, fieldErrors);
  if (Object.keys(fieldErrors).length) return { message: 'Revisa los campos marcados.', fieldErrors };
  return send('/categories', { method: 'POST', body: JSON.stringify({ code, name }) }, `Categoría ${code} creada.`);
}

export async function createSubcategoryAction(
  categoryCode: string,
  _: CatalogFormState,
  formData: FormData,
): Promise<CatalogFormState> {
  const suffix = text(formData, 'suffix').toUpperCase();
  const name = text(formData, 'name');
  const fieldErrors: FieldErrors = {};
  if (!suffix) fieldErrors.code = 'Escribe el sufijo del código.';
  else if (!SUFFIX.test(suffix)) fieldErrors.code = 'Solo letras sin tildes y números, sin espacios.';
  else if (`${categoryCode}-${suffix}`.length > 30) fieldErrors.code = 'El código completo admite máximo 30 caracteres.';
  validateName(name, fieldErrors);
  if (Object.keys(fieldErrors).length) return { message: 'Revisa los campos marcados.', fieldErrors };
  const code = `${categoryCode}-${suffix}`;
  return send(
    `/categories/${encodeURIComponent(categoryCode)}/subcategories`,
    { method: 'POST', body: JSON.stringify({ code, name }) },
    `SubCategoría ${code} agregada a ${categoryCode}.`,
  );
}

export async function renameAction(
  target: { kind: 'category' | 'subcategory'; code: string },
  _: CatalogFormState,
  formData: FormData,
): Promise<CatalogFormState> {
  const name = text(formData, 'name');
  const fieldErrors: FieldErrors = {};
  validateName(name, fieldErrors);
  if (Object.keys(fieldErrors).length) return { message: 'Revisa el nombre.', fieldErrors };
  const base = target.kind === 'category' ? '/categories' : '/subcategories';
  return send(
    `${base}/${encodeURIComponent(target.code)}`,
    { method: 'PUT', body: JSON.stringify({ name }) },
    `Nombre de ${target.code} actualizado.`,
  );
}

export async function deleteCatalogAction(target: {
  kind: 'category' | 'subcategory';
  code: string;
}): Promise<CatalogFormState> {
  const base = target.kind === 'category' ? '/categories' : '/subcategories';
  return send(
    `${base}/${encodeURIComponent(target.code)}`,
    { method: 'DELETE' },
    `${target.kind === 'category' ? 'Categoría' : 'SubCategoría'} ${target.code} eliminada.`,
  );
}
