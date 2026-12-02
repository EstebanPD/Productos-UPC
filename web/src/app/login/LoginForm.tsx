'use client';

import { useActionState } from 'react';
import { rememberBrowserTimeZone } from '@/lib/timezone';
import { loginAction, type LoginState } from '@/app/actions/auth';
import styles from './login.module.css';

export function LoginForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const error = state.error;

  return (
    <form action={action} onSubmit={() => rememberBrowserTimeZone()} className={styles.form}>
      {notice && !error && (
        <div className="notice notice-ok" role="status">
          <p>{notice}</p>
        </div>
      )}
      {error && (
        <div className="notice notice-error" role="alert">
          <p>{error}</p>
        </div>
      )}
      <div className="field">
        <label htmlFor="username">Usuario</label>
        <input
          id="username"
          name="username"
          type="email"
          className="input"
          autoComplete="username"
          spellCheck={false}
          placeholder="nombre@empresa.com…"
          defaultValue={state.username}
          required
          autoFocus
        />
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          autoComplete="current-password"
          required
        />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? 'Entrando…' : 'Iniciar sesión'}
      </button>
    </form>
  );
}
