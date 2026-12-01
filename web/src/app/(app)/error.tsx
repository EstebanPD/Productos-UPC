'use client';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="notice notice-error" role="alert" style={{ display: 'grid', gap: '0.75rem' }}>
      <p>
        No se pudo cargar esta página. Revisa que la API esté disponible e inténtalo de nuevo.
        {error.digest && ` Código para soporte: ${error.digest}.`}
      </p>
      <div>
        <button type="button" className="btn btn-secondary" onClick={reset}>
          Reintentar
        </button>
      </div>
    </div>
  );
}
