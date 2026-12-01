import Link from 'next/link';

export default function ProductNotFound() {
  return (
    <div style={{ maxWidth: '60ch' }}>
      <h1 style={{ fontSize: 'var(--step-3)' }}>Este producto no existe</h1>
      <p style={{ color: 'var(--ink-soft)' }}>
        Puede que lo hayan eliminado o que el enlace tenga un Id equivocado. Búscalo en el listado.
      </p>
      <Link href="/products" className="btn btn-primary">
        Ir al listado
      </Link>
    </div>
  );
}
