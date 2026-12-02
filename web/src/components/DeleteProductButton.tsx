'use client';

import { useRef, useState, useTransition } from 'react';
import { CircleAlert, Trash2, TriangleAlert } from 'lucide-react';
import { deleteProductAction } from '@/app/actions/products';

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
        className={variant === 'link' ? 'btn btn-quiet btn-icon btn-danger-ghost' : 'btn btn-secondary'}
        aria-label={variant === 'link' ? `Eliminar ${name}` : undefined}
        title={variant === 'link' ? 'Eliminar' : undefined}
        onClick={() => {
          setError(null);
          dialogRef.current?.showModal();
        }}
      >
        <Trash2 aria-hidden="true" />
        {variant === 'button' && 'Eliminar producto'}
      </button>
      <dialog ref={dialogRef} className="dialog" aria-labelledby={`del-title-${id}`}>
        <span className="dialog-icon" aria-hidden="true">
          <TriangleAlert />
        </span>
        <h2 id={`del-title-${id}`} className="dialog-title">
          ¿Eliminar este producto?
        </h2>
        <p className="dialog-body">
          Vas a eliminar <strong>{name}</strong> del catálogo. Esta acción no se puede deshacer.
        </p>
        {error && (
          <div className="notice notice-error" role="alert">
            <CircleAlert aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}
        <div className="dialog-actions">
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
