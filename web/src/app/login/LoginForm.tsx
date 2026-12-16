'use client';

import { useActionState } from 'react';
import { ArrowRight, CircleAlert, Info, Lock, Mail } from 'lucide-react';
import { rememberBrowserTimeZone } from '@/lib/timezone';
import { loginAction, type LoginState } from '@/app/actions/auth';
import styles from './login.module.css';

export function LoginForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const error = state.error;

  return (
    <form action={action} onSubmit={() => rememberBrowserTimeZone()} className={styles.form}>
      {notice && !error && (
        <div className="notice notice-warning" role="status">
          <Info aria-hidden="true" />
          <p>{notice}</p>
        </div>
      )}
      {error && (
        <div className="notice notice-error" role="alert">
          <CircleAlert aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}
      <div className="field">
        <label htmlFor="username">Usuario</label>
        <div className="input-wrap">
          <Mail aria-hidden="true" />
          <input
            id="username"
            name="username"
            type="email"
            className={`input ${styles.input}`}
            autoComplete="username"
            spellCheck={false}
            placeholder="nombre@empresa.com…"
            defaultValue={state.username}
            required
            autoFocus
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <div className="input-wrap">
          <Lock aria-hidden="true" />
          <input
            id="password"
            name="password"
            type="password"
            className={`input ${styles.input}`}
            autoComplete="current-password"
            required
          />
        </div>
      </div>
      <button type="submit" className={`btn btn-primary ${styles.submit}`} disabled={pending}>
        {pending ? 'Entrando…' : 'Iniciar sesión'}
        {!pending && <ArrowRight aria-hidden="true" />}
      </button>
    </form>
  );
}
