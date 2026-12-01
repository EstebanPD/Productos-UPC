'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError, apiFetch } from '@/lib/api';
import type { FieldErrors, Product } from '@/lib/types';

export interface ProductFormState {
  message?: string;
  fieldErrors?: FieldErrors;
}

const UPC = /^\d{12}$/;

function readForm(formData: FormData) {
  return {
    upcCode: String(formData.get('upcCode') ?? '').trim(),
    upcDescription: String(formData.get('upcDescription') ?? '').trim(),
    categoryCode: String(formData.get('categoryCode') ?? '').trim(),
    subCategoryCode: String(formData.get('subCategoryCode') ?? '').trim(),
  };
}

/** Misma validación que el Front muestra en vivo; la API vuelve a validar (400). */
function validate(data: ReturnType<typeof readForm>): FieldErrors {
  const errors: FieldErrors = {};
  if (!data.upcCode) errors.upcCode = 'El código UPC es obligatorio.';
  else if (!UPC.test(data.upcCode)) errors.upcCode = 'El código UPC debe tener 12 dígitos.';
  if (!data.categoryCode) errors.categoryCode = 'Elige una categoría.';
  if (!data.subCategoryCode) errors.subCategoryCode = 'Elige una subcategoría.';
  if (data.upcDescription.length > 200) errors.upcDescription = 'Máximo 200 caracteres.';
  return errors;
}

function fromApiError(err: ApiError): ProductFormState {
  if (err.status === 403) return { message: 'Tu rol solo permite consultar productos.' };
  if (err.status === 404) return { message: 'Este producto ya no existe. Vuelve al listado.' };
  if (err.status >= 500) {
    return {
      message: `La API no pudo guardar el producto. Código para soporte: ${err.body.errorId ?? 'sin código'}.`,
    };
  }
  const fieldErrors: FieldErrors = {};
  for (const e of err.body.errors ?? []) fieldErrors[e.field] = e.messages[0];
  return { message: err.body.message, fieldErrors };
}

export async function saveProductAction(
  id: number | null,
  _: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const data = readForm(formData);
  const fieldErrors = validate(data);
  if (Object.keys(fieldErrors).length > 0) {
    return { message: 'Revisa los campos marcados.', fieldErrors };
  }

  let saved: Product;
  try {
    saved = await apiFetch<Product>(id ? `/products/${id}` : '/products', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify({ ...data, upcDescription: data.upcDescription || undefined }),
    });
  } catch (err) {
    if (err instanceof ApiError) return fromApiError(err);
    throw err;
  }

  revalidatePath('/products');
  redirect(`/products?${id ? 'actualizado' : 'creado'}=${saved.id}`);
}

export async function deleteProductAction(id: number): Promise<{ message?: string }> {
  try {
    await apiFetch<void>(`/products/${id}`, { method: 'DELETE' });
  } catch (err) {
    if (err instanceof ApiError && err.status !== 404) return fromApiError(err);
    if (!(err instanceof ApiError)) throw err;
  }
  revalidatePath('/products');
  redirect('/products?eliminado=1');
}
