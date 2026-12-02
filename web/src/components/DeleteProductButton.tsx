'use client';

import { useRef, useState, useTransition } from 'react';
import { deleteProductAction } from '@/app/actions/products';
import styles from './DeleteProductButton.module.css';

interface Props {
  id: number;
  name: string;
  variant?: 'button' | 'link';
}

/** Pide confirmación en un diálogo accesible antes de eliminar. */
export function DeleteProductButton({ id, name, variant = 'button' }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const confirm = () =>
    startTransition(async () => {
      const result = await deleteProductAction(id);
      if (result?.message) setError(result.message);
    });

  return (
    <>
      <button
        type="button"
        className={variant === 'link' ? styles.link : 'btn btn-secondary'}
        aria-label={variant === 'link' ? `Eliminar ${name}` : undefined}
        onClick={() => {
          setError(null);
          dialogRef.current?.showModal();
        }}
      >
        {variant === 'link' ? 'Eliminar' : 'Eliminar producto'}
      </button>
      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={`del-title-${id}`}>
        <h2 id={`del-title-${id}`} className={styles.title}>
          ¿Eliminar este producto?
        </h2>
        <p className={styles.body}>
          Vas a eliminar <strong>{name}</strong> del catálogo. Esta acción no se puede deshacer.
        </p>
        {error && (
          <p className="notice notice-error" role="alert">
            {error}
          </p>
        )}
        <div className={styles.actions}>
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
            {pending ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </dialog>
    </>
  );
}
