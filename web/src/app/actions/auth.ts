'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { clientIpHeaders } from '@/lib/client-ip';
import { API_URL, COOKIE_SECURE, SESSION_COOKIE } from '@/lib/config';

export interface LoginState {
  error?: string;
  username?: string;
}

export async function loginAction(_: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!username || !password) {
    return { error: 'Escribe tu usuario y tu contraseña.', username };
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await clientIpHeaders()) },
      body: JSON.stringify({ username, password }),
      cache: 'no-store',
    });
  } catch {
    return { error: 'No hay conexión con la API. Revisa que esté levantada.', username };
  }

  if (res.status === 429) {
    return { error: 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.', username };
  }
  if (res.status === 400 || res.status === 401) {
    return { error: 'Usuario o contraseña incorrectos.', username };
  }
  if (!res.ok) {
    console.error(`Login: la API respondió ${res.status}`);
    return { error: 'No se pudo iniciar sesión por un problema del servidor. Inténtalo de nuevo.', username };
  }

  const { accessToken, expiresAt } = (await res.json()) as { accessToken: string; expiresAt: string };
  (await cookies()).set(SESSION_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure: COOKIE_SECURE,
    path: '/',
    expires: new Date(expiresAt),
  });
  redirect('/products');
}

export async function logoutAction(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect('/login');
}
