import Link from 'next/link';
import { ArrowLeft, PackageX } from 'lucide-react';

export default function ProductNotFound() {
  return (
    <div className="card empty-state" style={{ maxWidth: 560, margin: '3rem auto 0', padding: '3.5rem 2rem' }}>
      <span className="empty-icon" aria-hidden="true">
        <PackageX />
      </span>
      <h1 style={{ fontSize: 'var(--step-2)', fontWeight: 600 }}>Este producto no existe</h1>
      <p>Puede que lo hayan eliminado o que el enlace tenga un Id equivocado. Búscalo en el listado.</p>
      <Link href="/products" className="btn btn-primary" style={{ marginTop: '1rem' }}>
        <ArrowLeft aria-hidden="true" />
        Ir al listado
      </Link>
    </div>
  );
}
