'use server';

import { revalidatePath } from 'next/cache';
import { ApiError, apiFetch } from '@/lib/api';
import type { FieldErrors } from '@/lib/types';

export interface UserFormState {
  ok?: string;
  message?: string;
  fieldErrors?: FieldErrors;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const readUsername = (formData: FormData) => String(formData.get('username') ?? '').trim().toLowerCase();
// La contraseña no se recorta: los espacios forman parte de ella.
const readPassword = (formData: FormData) => String(formData.get('password') ?? '');

function checkUsername(username: string, errors: FieldErrors) {
  if (!username) errors.username = 'Escribe el correo del usuario.';
  else if (username.length > 150 || !EMAIL.test(username)) errors.username = 'Escribe un correo válido.';
}

function checkPassword(password: string, errors: FieldErrors) {
  if (!password) errors.password = 'Escribe una contraseña.';
  else if (password.length < 10) errors.password = 'Mínimo 10 caracteres.';
  else if (new TextEncoder().encode(password).length > 72)
    errors.password = 'Es demasiado larga: máximo 72 caracteres (las tildes y la ñ cuentan doble).';
}

function fromApiError(err: ApiError): UserFormState {
  if (err.status === 403) return { message: 'Tu rol no permite administrar usuarios.' };
  if (err.status === 404) return { message: 'Ese usuario ya no existe. Recarga la página.' };
  if (err.status >= 500) {
    return { message: `La API no pudo guardar el cambio. Código para soporte: ${err.body.errorId ?? 'sin código'}.` };
  }
  const fieldErrors: FieldErrors = {};
  for (const e of err.body.errors ?? []) fieldErrors[e.field] = e.messages[0];
  return { message: err.body.message, fieldErrors };
}

async function send(path: string, init: RequestInit, ok: string): Promise<UserFormState> {
  try {
    await apiFetch<unknown>(path, init);
  } catch (err) {
    if (err instanceof ApiError) return fromApiError(err);
    throw err;
  }
  revalidatePath('/users');
  return { ok };
}

const invalid = (fieldErrors: FieldErrors): UserFormState | null =>
  Object.values(fieldErrors).some(Boolean) ? { message: 'Revisa los campos marcados.', fieldErrors } : null;

export async function createUserAction(_: UserFormState, formData: FormData): Promise<UserFormState> {
  const username = readUsername(formData);
  const password = readPassword(formData);
  const fieldErrors: FieldErrors = {};
  checkUsername(username, fieldErrors);
  checkPassword(password, fieldErrors);
  return (
    invalid(fieldErrors) ??
    send('/users', { method: 'POST', body: JSON.stringify({ username, password }) }, `Usuario ${username} creado con rol manager.`)
  );
}

export async function renameUserAction(id: number, _: UserFormState, formData: FormData): Promise<UserFormState> {
  const username = readUsername(formData);
  const fieldErrors: FieldErrors = {};
  checkUsername(username, fieldErrors);
  return (
    invalid(fieldErrors) ??
    send(`/users/${id}`, { method: 'PUT', body: JSON.stringify({ username }) }, `Correo actualizado a ${username}.`)
  );
}

export async function changePasswordAction(
  target: { id: number; username: string },
  _: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  const password = readPassword(formData);
  const fieldErrors: FieldErrors = {};
  checkPassword(password, fieldErrors);
  return (
    invalid(fieldErrors) ??
    send(
      `/users/${target.id}/password`,
      { method: 'PUT', body: JSON.stringify({ password }) },
      `Contraseña de ${target.username} cambiada. Sus sesiones abiertas se cerraron.`,
    )
  );
}

export async function deleteUserAction(target: { id: number; username: string }): Promise<UserFormState> {
  return send(`/users/${target.id}`, { method: 'DELETE' }, `Usuario ${target.username} eliminado.`);
}
