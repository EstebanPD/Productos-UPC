'use client';

import { CloudOff, RotateCw } from 'lucide-react';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div
      className="card empty-state"
      role="alert"
      style={{ maxWidth: 560, margin: '3rem auto 0', padding: '3.5rem 2rem' }}
    >
      <span className="empty-icon" aria-hidden="true">
        <CloudOff />
      </span>
      <h1 style={{ fontSize: 'var(--step-2)', fontWeight: 600 }}>No se pudo cargar esta página</h1>
      <p>
        Revisa que la API esté disponible e inténtalo de nuevo.
        {error.digest && (
          <>
            {' '}
            Código para soporte: <span className="mono">{error.digest}</span>.
          </>
        )}
      </p>
      <button type="button" className="btn btn-secondary" onClick={reset} style={{ marginTop: '1rem' }}>
        <RotateCw aria-hidden="true" />
        Reintentar
      </button>
    </div>
  );
}
