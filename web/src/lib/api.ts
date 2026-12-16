import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { clientIpHeaders } from './client-ip';
import { API_URL, SESSION_COOKIE } from './config';
import type { ApiErrorBody, Category, CategoryNode, ManagedUser, Product, SessionUser } from './types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: ApiErrorBody,
  ) {
    super(body.message ?? `Error ${status}`);
  }
}

/**
 * Llama a la API desde el servidor de Next con el token de la cookie httpOnly.
 * El token nunca llega al JavaScript del navegador (mitiga robo por XSS).
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect('/login');

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
      ...(await clientIpHeaders()),
      ...init.headers,
    },
  });

  if (res.status === 401) redirect('/login?reason=session');
  if (res.status === 204) return undefined as T;

  const body = await res.json().catch(() => ({ statusCode: res.status }));
  if (!res.ok) throw new ApiError(res.status, body as ApiErrorBody);
  return body as T;
}

export const getSessionUser = cache(() => apiFetch<SessionUser>('/auth/me'));
export const getProducts = () => apiFetch<Product[]>('/products');
export const getCategories = cache(() => apiFetch<Category[]>('/categories'));
export const getCategoryTree = () => apiFetch<CategoryNode[]>('/categories/tree');
export const getManagers = () => apiFetch<ManagedUser[]>('/users');

export async function getProduct(id: string): Promise<Product | null> {
  if (!/^\d+$/.test(id)) return null;
  try {
    return await apiFetch<Product>(`/products/${id}`);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) return null;
    throw err;
  }
}
