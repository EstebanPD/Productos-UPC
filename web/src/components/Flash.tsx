'use client';

import { useRouter } from 'next/navigation';

/** Confirmación tras crear, editar o eliminar. Se puede cerrar y no reaparece al recargar. */
export function Flash({ message }: { message: string }) {
  const router = useRouter();
  return (
    <div className="notice notice-ok" role="status" style={{ marginBottom: '1rem' }}>
      <p>{message}</p>
      <button type="button" className="btn-quiet btn" onClick={() => router.replace('/products')}>
        Cerrar
      </button>
    </div>
  );
}
