'use client';

import { useActionState, useEffect, useId, useRef, useState, useTransition } from 'react';
import {
  changePasswordAction,
  createUserAction,
  deleteUserAction,
  renameUserAction,
  type UserFormState,
} from '@/app/actions/users';
import { formatDate } from '@/lib/timezone';
import type { ManagedUser } from '@/lib/types';
import panel from './CategoryManager.module.css';
import styles from './UserManager.module.css';

type Done = (message: string) => void;

function useOnSuccess(state: UserFormState, onDone: (msg: string) => void) {
  const last = useRef<UserFormState | null>(null);
  useEffect(() => {
    if (state.ok && last.current !== state) {
      last.current = state;
      onDone(state.ok);
    }
  }, [state, onDone]);
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <span id={id} className="error">
      {message}
    </span>
  ) : null;
}

function FormError({ state }: { state: UserFormState }) {
  return state.message && !state.fieldErrors ? (
    <p className="notice notice-error" role="alert">
      {state.message}
    </p>
  ) : null;
}

/** Campo de contraseña con botón para mostrarla (evita errores de tipeo sin confirmar dos veces). */
function PasswordField({ id, label, error }: { id: string; label: string; error?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={styles.password}>
        <input
          id={id}
          name="password"
          type={visible ? 'text' : 'password'}
          className="input"
          autoComplete="new-password"
          spellCheck={false}
          maxLength={72}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-hint ${id}-err`}
        />
        <button
          type="button"
          className="btn btn-quiet"
          aria-pressed={visible}
          aria-controls={id}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      <span id={`${id}-hint`} className="hint">
        Entre 10 y 72 caracteres. Una frase larga es más segura que una clave corta con símbolos.
      </span>
      <FieldError id={`${id}-err`} message={error} />
    </div>
  );
}

export function UserManager({ users, timeZone }: { users: ManagedUser[]; timeZone: string }) {
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const done = useRef<Done>((msg) => {
    setStatus(msg);
    setOpen(null);
  }).current;

  return (
    <div className={panel.layout}>
      <div aria-live="polite" className={panel.status}>
        {status && (
          <div className="notice notice-ok">
            <p>{status}</p>
            <button type="button" className="btn btn-quiet" onClick={() => setStatus('')}>
              Cerrar
            </button>
          </div>
        )}
      </div>

      <NewUserForm onDone={done} />

      <section aria-labelledby="users-title" className={panel.list}>
        <div className={panel.listHead}>
          <h2 id="users-title" className={panel.h2}>
            Usuarios manager
          </h2>
          <p className={panel.count}>
            {users.length === 1 ? '1 usuario' : `${users.length} usuarios`} · solo consulta del catálogo
          </p>
        </div>

        {users.length === 0 ? (
          <p className={panel.empty}>Todavía no hay usuarios manager. Crea el primero arriba.</p>
        ) : (
          <ul className={styles.list}>
            {users.map((u) => (
              <li key={u.id} className={styles.user}>
                <div className={styles.row}>
                  <div className={styles.who}>
                    <span className={styles.email}>{u.username}</span>
                    <span className={panel.meta}>
                      Creado el {formatDate(u.createdAt, timeZone)}
                      {u.passwordChangedAt && ` · contraseña cambiada el ${formatDate(u.passwordChangedAt, timeZone)}`}
                    </span>
                  </div>
                  <span className={styles.role}>Manager</span>
                  <div className={panel.rowActions}>
                    <button
                      type="button"
                      className="btn btn-quiet"
                      aria-expanded={open === `mail:${u.id}`}
                      aria-label={`Cambiar el correo de ${u.username}`}
                      onClick={() => setOpen(open === `mail:${u.id}` ? null : `mail:${u.id}`)}
                    >
                      Cambiar correo
                    </button>
                    <button
                      type="button"
                      className="btn btn-quiet"
                      aria-expanded={open === `pass:${u.id}`}
                      aria-label={`Cambiar la contraseña de ${u.username}`}
                      onClick={() => setOpen(open === `pass:${u.id}` ? null : `pass:${u.id}`)}
                    >
                      Cambiar contraseña
                    </button>
                    <DeleteUserButton user={u} onDone={done} />
                  </div>
                </div>
                {open === `mail:${u.id}` && <RenameForm user={u} onDone={done} onCancel={() => setOpen(null)} />}
                {open === `pass:${u.id}` && <PasswordForm user={u} onDone={done} onCancel={() => setOpen(null)} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function NewUserForm({ onDone }: { onDone: Done }) {
  const [state, action, pending] = useActionState(createUserAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();
  useOnSuccess(state, (msg) => {
    formRef.current?.reset();
    onDone(msg);
  });
  const err = state.ok ? undefined : state.fieldErrors;

  return (
    <form ref={formRef} action={action} noValidate className={panel.card} aria-labelledby={`${id}-t`}>
      <div>
        <h2 id={`${id}-t`} className={panel.h2}>
          Nuevo usuario manager
        </h2>
        <p className={styles.lead}>Podrá iniciar sesión y consultar el catálogo, pero no crear, editar ni eliminar.</p>
      </div>
      <FormError state={state} />
      <div className={styles.formRow}>
        <div className="field">
          <label htmlFor={`${id}-user`}>Correo</label>
          <input
            id={`${id}-user`}
            name="username"
            type="email"
            className="input"
            autoComplete="off"
            spellCheck={false}
            maxLength={150}
            placeholder="nombre@empresa.com…"
            aria-invalid={Boolean(err?.username)}
            aria-describedby={`${id}-user-err`}
          />
          <FieldError id={`${id}-user-err`} message={err?.username} />
        </div>
        <PasswordField id={`${id}-pass`} label="Contraseña inicial" error={err?.password} />
        <div className={panel.submit}>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Creando…' : 'Crear usuario'}
          </button>
        </div>
      </div>
    </form>
  );
}

function RenameForm({ user, onDone, onCancel }: { user: ManagedUser; onDone: Done; onCancel: () => void }) {
  const [state, action, pending] = useActionState(renameUserAction.bind(null, user.id), {});
  const id = useId();
  useOnSuccess(state, onDone);
  const err = state.ok ? undefined : state.fieldErrors?.username;
  return (
    <form action={action} noValidate className={panel.inlineForm} aria-label={`Cambiar el correo de ${user.username}`}>
      <FormError state={state} />
      <div className={panel.formRow}>
        <div className="field">
          <label htmlFor={`${id}-user`}>Nuevo correo</label>
          <input
            id={`${id}-user`}
            name="username"
            type="email"
            className="input"
            autoComplete="off"
            spellCheck={false}
            maxLength={150}
            defaultValue={user.username}
            autoFocus
            aria-invalid={Boolean(err)}
            aria-describedby={`${id}-hint ${id}-err`}
          />
          <span id={`${id}-hint`} className="hint">
            Es el usuario con el que inicia sesión. La contraseña no cambia.
          </span>
          <FieldError id={`${id}-err`} message={err} />
        </div>
        <div className={panel.submit}>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={pending}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}

function PasswordForm({ user, onDone, onCancel }: { user: ManagedUser; onDone: Done; onCancel: () => void }) {
  const [state, action, pending] = useActionState(
    changePasswordAction.bind(null, { id: user.id, username: user.username }),
    {},
  );
  const id = useId();
  useOnSuccess(state, onDone);
  return (
    <form
      action={action}
      noValidate
      className={panel.inlineForm}
      aria-label={`Cambiar la contraseña de ${user.username}`}
    >
      <FormError state={state} />
      <p className={styles.note}>Al guardar se cierran las sesiones que {user.username} tenga abiertas.</p>
      <div className={panel.formRow}>
        <PasswordField id={`${id}-pass`} label="Nueva contraseña" error={state.ok ? undefined : state.fieldErrors?.password} />
        <div className={panel.submit}>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Guardando…' : 'Cambiar contraseña'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={pending}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}

function DeleteUserButton({ user, onDone }: { user: ManagedUser; onDone: Done }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  const confirm = () =>
    startTransition(async () => {
      const result = await deleteUserAction({ id: user.id, username: user.username });
      if (result.ok) {
        dialogRef.current?.close();
        onDone(result.ok);
      } else setError(result.message ?? 'No se pudo eliminar.');
    });

  return (
    <>
      <button
        type="button"
        className={`btn btn-quiet ${panel.danger}`}
        aria-label={`Eliminar a ${user.username}`}
        onClick={() => {
          setError(null);
          dialogRef.current?.showModal();
        }}
      >
        Eliminar
      </button>
      <dialog ref={dialogRef} className={panel.dialog} aria-labelledby={`${id}-t`}>
        <h2 id={`${id}-t`} className={panel.dialogTitle}>
          ¿Eliminar a {user.username}?
        </h2>
        <p className={panel.dialogBody}>
          No podrá volver a iniciar sesión y sus sesiones abiertas se cierran de inmediato. Los productos que haya
          registrado no cambian. Esta acción no se puede deshacer.
        </p>
        {error && (
          <p className="notice notice-error" role="alert">
            {error}
          </p>
        )}
        <div className={panel.dialogActions}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
            disabled={pending}
            autoFocus
          >
            Cancelar
          </button>
          <button type="button" className="btn btn-danger" onClick={confirm} disabled={pending}>
            {pending ? 'Eliminando…' : 'Eliminar usuario'}
          </button>
        </div>
      </dialog>
    </>
  );
}
