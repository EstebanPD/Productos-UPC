'use client';

import { useRouter } from 'next/navigation';
import { CircleCheck, X } from 'lucide-react';

/** Confirmación tras crear, editar o eliminar. Se puede cerrar y no reaparece al recargar. */
export function Flash({ message }: { message: string }) {
  const router = useRouter();
  return (
    <div
      className="notice notice-ok"
      role="status"
      style={{ marginBottom: '1.5rem', alignItems: 'center', animation: 'rise-in 240ms var(--ease)' }}
    >
      <CircleCheck aria-hidden="true" style={{ marginTop: 0 }} />
      <p>{message}</p>
      <button
        type="button"
        className="btn btn-quiet btn-icon btn-sm"
        aria-label="Cerrar aviso"
        onClick={() => router.replace('/products')}
      >
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
