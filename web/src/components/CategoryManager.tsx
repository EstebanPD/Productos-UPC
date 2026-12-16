'use client';

import { useActionState, useEffect, useId, useRef, useState, useTransition } from 'react';
import {
  createCategoryAction,
  createSubcategoryAction,
  deleteCatalogAction,
  renameAction,
  type CatalogFormState,
} from '@/app/actions/categories';
import { CircleCheck, CornerDownRight, FolderPlus, FolderTree, Pencil, Plus, Trash2, TriangleAlert, Info, X } from 'lucide-react';
import { toneFor } from '@/lib/tone';
import type { CatalogNode, CategoryNode } from '@/lib/types';
import styles from './CategoryManager.module.css';

type Kind = 'category' | 'subcategory';
type Done = (message: string) => void;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Ejecuta onDone una vez por cada respuesta exitosa del servidor. */
function useOnSuccess(state: CatalogFormState, onDone: (msg: string) => void) {
  const last = useRef<CatalogFormState | null>(null);
  useEffect(() => {
    if (state.ok && last.current !== state) {
      last.current = state;
      onDone(state.ok);
    }
  }, [state, onDone]);
}

export function CategoryManager({ tree }: { tree: CategoryNode[] }) {
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const done = useRef<Done>((msg) => {
    setStatus(msg);
    setOpen(null);
  }).current;

  const totalSubs = tree.reduce((n, c) => n + c.subcategories.length, 0);

  return (
    <div className={styles.layout}>
      <div aria-live="polite" className={styles.status}>
        {status && (
          <div className="notice notice-ok" style={{ alignItems: 'center' }}>
            <CircleCheck aria-hidden="true" style={{ marginTop: 0 }} />
            <p>{status}</p>
            <button
              type="button"
              className="btn btn-quiet btn-icon btn-sm"
              aria-label="Cerrar aviso"
              onClick={() => setStatus('')}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <NewCategoryForm onDone={done} />

      <section aria-labelledby="catalog-title" className={styles.list}>
        <div className={styles.listHead}>
          <h2 id="catalog-title" className={styles.h2}>
            Catálogo actual
          </h2>
          <p className={styles.count}>
            {plural(tree.length, 'categoría', 'categorías')} · {plural(totalSubs, 'subcategoría', 'subcategorías')}
          </p>
        </div>

        {tree.length === 0 && (
          <div className={`card empty-state ${styles.emptyCard}`}>
            <span className="empty-icon" aria-hidden="true">
              <FolderTree />
            </span>
            <h3>Todavía no hay categorías</h3>
            <p>Crea la primera con el formulario de arriba.</p>
          </div>
        )}

        {tree.map((cat) => (
          <article key={cat.code} className={styles.category} aria-labelledby={`cat-${cat.code}`}>
            <header className={styles.catHead}>
              <div className={styles.catTitle}>
                <span className={styles.catIcon} data-tone={toneFor(cat.code)} aria-hidden="true">
                  <FolderTree />
                </span>
                <span className="badge" data-tone={toneFor(cat.code)}>
                  {cat.code}
                </span>
                <h3 id={`cat-${cat.code}`} className={styles.name}>
                  {cat.name ?? <span className={styles.unnamed}>Sin nombre</span>}
                </h3>
                <span className={styles.meta}>
                  {plural(cat.subcategories.length, 'subcategoría', 'subcategorías')} ·{' '}
                  {plural(cat.productCount, 'producto', 'productos')}
                </span>
              </div>
              <div className={styles.rowActions}>
                <button
                  type="button"
                  className="btn btn-quiet btn-sm"
                  aria-expanded={open === `rename:${cat.code}`}
                  onClick={() => setOpen(open === `rename:${cat.code}` ? null : `rename:${cat.code}`)}
                >
                  <Pencil aria-hidden="true" />
                  {cat.name ? 'Renombrar' : 'Poner nombre'}
                </button>
                <DeleteButton
                  kind="category"
                  node={cat}
                  blockedBy={
                    cat.subcategories.length > 0
                      ? `Tiene ${plural(cat.subcategories.length, 'subcategoría', 'subcategorías')}: elimínalas primero.`
                      : null
                  }
                  onDone={done}
                />
              </div>
            </header>

            {open === `rename:${cat.code}` && (
              <RenameForm kind="category" node={cat} onDone={done} onCancel={() => setOpen(null)} />
            )}

            {cat.subcategories.length > 0 ? (
              <ul className={styles.subs}>
                {cat.subcategories.map((sub) => (
                  <li key={sub.code} className={styles.sub}>
                    <div className={styles.subRow}>
                      <span className={styles.subCode}>
                        <CornerDownRight aria-hidden="true" />
                        {sub.code}
                      </span>
                      <span className={styles.subName}>
                        {sub.name ?? <span className={styles.unnamed}>Sin nombre</span>}
                      </span>
                      <span className={styles.meta}>{plural(sub.productCount, 'producto', 'productos')}</span>
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          className="btn btn-quiet btn-icon"
                          aria-expanded={open === `rename:${sub.code}`}
                          aria-label={`${sub.name ? 'Renombrar' : 'Poner nombre a'} ${sub.code}`}
                          title={sub.name ? 'Renombrar' : 'Poner nombre'}
                          onClick={() => setOpen(open === `rename:${sub.code}` ? null : `rename:${sub.code}`)}
                        >
                          <Pencil aria-hidden="true" />
                        </button>
                        <DeleteButton
                          kind="subcategory"
                          node={sub}
                          compact
                          blockedBy={
                            sub.productCount > 0
                              ? `Tiene ${plural(sub.productCount, 'producto', 'productos')}: reasígnalos o elimínalos primero.`
                              : null
                          }
                          onDone={done}
                        />
                      </div>
                    </div>
                    {open === `rename:${sub.code}` && (
                      <RenameForm kind="subcategory" node={sub} onDone={done} onCancel={() => setOpen(null)} />
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>Todavía no tiene subcategorías. Agrega la primera abajo.</p>
            )}

            {open === `add:${cat.code}` ? (
              <AddSubcategoryForm category={cat.code} onDone={done} onCancel={() => setOpen(null)} />
            ) : (
              <button
                type="button"
                className={`btn btn-quiet btn-sm ${styles.addSub}`}
                onClick={() => setOpen(`add:${cat.code}`)}
              >
                <Plus aria-hidden="true" />
                Agregar subcategoría a {cat.code}
              </button>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <span id={id} className="error">
      <Info aria-hidden="true" size={13} />
      {message}
    </span>
  ) : null;
}

function NewCategoryForm({ onDone }: { onDone: Done }) {
  const [state, action, pending] = useActionState(createCategoryAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();
  useOnSuccess(state, (msg) => {
    formRef.current?.reset();
    onDone(msg);
  });
  const err = state.ok ? undefined : state.fieldErrors;

  return (
    <form ref={formRef} action={action} noValidate className={styles.card} aria-labelledby={`${id}-t`}>
      <div className={styles.cardHead}>
        <span className={styles.headIcon} aria-hidden="true">
          <FolderPlus />
        </span>
        <div>
          <h2 id={`${id}-t`} className={styles.h2}>
            Nueva categoría
          </h2>
          <p className={styles.cardLead}>Las subcategorías se agregan después, dentro de cada categoría.</p>
        </div>
      </div>
      {state.message && !state.fieldErrors && (
        <p className="notice notice-error" role="alert">
          {state.message}
        </p>
      )}
      <div className={styles.formRow}>
        <div className="field">
          <label htmlFor={`${id}-code`}>Código</label>
          <input
            id={`${id}-code`}
            name="code"
            className={`input ${styles.upper}`}
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            placeholder="HOG…"
            aria-invalid={Boolean(err?.code)}
            aria-describedby={`${id}-code-hint ${id}-code-err`}
          />
          <span id={`${id}-code-hint`} className="hint">
            Letras y números, sin espacios. No se puede cambiar después.
          </span>
          <FieldError id={`${id}-code-err`} message={err?.code} />
        </div>
        <div className="field">
          <label htmlFor={`${id}-name`}>Nombre</label>
          <input
            id={`${id}-name`}
            name="name"
            className="input"
            autoComplete="off"
            maxLength={80}
            placeholder="Hogar y limpieza…"
            aria-invalid={Boolean(err?.name)}
            aria-describedby={`${id}-name-err`}
          />
          <FieldError id={`${id}-name-err`} message={err?.name} />
        </div>
        <div className={styles.submit}>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            <Plus aria-hidden="true" />
            {pending ? 'Creando…' : 'Crear categoría'}
          </button>
        </div>
      </div>
    </form>
  );
}

function AddSubcategoryForm({ category, onDone, onCancel }: { category: string; onDone: Done; onCancel: () => void }) {
  const [state, action, pending] = useActionState(createSubcategoryAction.bind(null, category), {});
  const id = useId();
  useOnSuccess(state, onDone);
  const err = state.ok ? undefined : state.fieldErrors;

  return (
    <form action={action} noValidate className={styles.inlineForm} aria-label={`Nueva subcategoría de ${category}`}>
      {state.message && !state.fieldErrors && (
        <p className="notice notice-error" role="alert">
          {state.message}
        </p>
      )}
      <div className={styles.formRow}>
        <div className="field">
          <label htmlFor={`${id}-suffix`}>Código</label>
          <div className={styles.prefixed}>
            <span className={styles.prefix} aria-hidden="true">
              {category}-
            </span>
            <input
              id={`${id}-suffix`}
              name="suffix"
              className={`input ${styles.upper}`}
              autoComplete="off"
              spellCheck={false}
              maxLength={Math.max(1, 29 - category.length)}
              placeholder="LIM…"
              autoFocus
              aria-invalid={Boolean(err?.code)}
              aria-describedby={`${id}-suffix-hint ${id}-suffix-err`}
            />
          </div>
          <span id={`${id}-suffix-hint`} className="hint">
            Queda como {category}-SUFIJO dentro de {category}.
          </span>
          <FieldError id={`${id}-suffix-err`} message={err?.code} />
        </div>
        <div className="field">
          <label htmlFor={`${id}-name`}>Nombre</label>
          <input
            id={`${id}-name`}
            name="name"
            className="input"
            autoComplete="off"
            maxLength={80}
            placeholder="Limpieza…"
            aria-invalid={Boolean(err?.name)}
            aria-describedby={`${id}-name-err`}
          />
          <FieldError id={`${id}-name-err`} message={err?.name} />
        </div>
        <div className={styles.submit}>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            <Plus aria-hidden="true" />
            {pending ? 'Agregando…' : 'Agregar'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={pending}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}

function RenameForm({
  kind,
  node,
  onDone,
  onCancel,
}: {
  kind: Kind;
  node: CatalogNode;
  onDone: Done;
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(renameAction.bind(null, { kind, code: node.code }), {});
  const id = useId();
  useOnSuccess(state, onDone);
  const err = state.ok ? undefined : state.fieldErrors?.name;

  return (
    <form action={action} noValidate className={styles.inlineForm} aria-label={`Renombrar ${node.code}`}>
      {state.message && !state.fieldErrors && (
        <p className="notice notice-error" role="alert">
          {state.message}
        </p>
      )}
      <div className={styles.formRow}>
        <div className="field">
          <label htmlFor={`${id}-name`}>Nombre de {node.code}</label>
          <input
            id={`${id}-name`}
            name="name"
            className="input"
            autoComplete="off"
            maxLength={80}
            defaultValue={node.name ?? ''}
            autoFocus
            aria-invalid={Boolean(err)}
            aria-describedby={`${id}-hint ${id}-err`}
          />
          <span id={`${id}-hint`} className="hint">
            El código {node.code} no cambia, así que los productos no se ven afectados.
          </span>
          <FieldError id={`${id}-err`} message={err} />
        </div>
        <div className={styles.submit}>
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

function DeleteButton({
  kind,
  node,
  blockedBy,
  onDone,
  compact = false,
}: {
  kind: Kind;
  node: CatalogNode;
  blockedBy: string | null;
  onDone: Done;
  compact?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const label = kind === 'category' ? 'categoría' : 'subcategoría';

  const confirm = () =>
    startTransition(async () => {
      const result = await deleteCatalogAction({ kind, code: node.code });
      if (result.ok) {
        dialogRef.current?.close();
        onDone(result.ok);
      } else setError(result.message ?? 'No se pudo eliminar.');
    });

  return (
    <>
      <button
        type="button"
        className={`btn btn-quiet btn-danger-ghost ${compact ? 'btn-icon' : 'btn-sm'}`}
        aria-label={`Eliminar ${label} ${node.code}`}
        title={compact ? 'Eliminar' : undefined}
        onClick={() => {
          setError(null);
          dialogRef.current?.showModal();
        }}
      >
        <Trash2 aria-hidden="true" />
        {!compact && 'Eliminar'}
      </button>
      <dialog ref={dialogRef} className="dialog" aria-labelledby={`${id}-t`}>
        <span className="dialog-icon" data-tone={blockedBy ? 'neutral' : undefined} aria-hidden="true">
          {blockedBy ? <Info /> : <TriangleAlert />}
        </span>
        <h2 id={`${id}-t`} className="dialog-title">
          {blockedBy ? `No se puede eliminar ${node.code}` : `¿Eliminar la ${label} ${node.code}?`}
        </h2>
        <p className="dialog-body">
          {blockedBy ??
            `${node.name ? `«${node.name}» dejará` : 'Dejará'} de aparecer al registrar y filtrar productos. Esta acción no se puede deshacer.`}
        </p>
        {error && (
          <p className="notice notice-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
            disabled={pending}
            autoFocus
          >
            {blockedBy ? 'Entendido' : 'Cancelar'}
          </button>
          {!blockedBy && (
            <button type="button" className="btn btn-danger" onClick={confirm} disabled={pending}>
              {pending ? 'Eliminando…' : 'Eliminar'}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
