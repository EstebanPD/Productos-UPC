import Link from 'next/link';
import { ArrowLeft, Lock } from 'lucide-react';

interface Props {
  title: string;
  message: string;
  back: { href: string; label: string };
}

/** Aviso para cuando un usuario entra por URL a una acción que su rol no permite. */
export function RoleNotice({ title, message, back }: Props) {
  return (
    <div className="card empty-state" role="alert" style={{ maxWidth: 560, margin: '3rem auto 0', padding: '3.5rem 2rem' }}>
      <span className="empty-icon" aria-hidden="true">
        <Lock />
      </span>
      <h1 style={{ fontSize: 'var(--step-2)', fontWeight: 600 }}>{title}</h1>
      <p>{message}</p>
      <Link href={back.href} className="btn btn-secondary" style={{ marginTop: '1rem' }}>
        <ArrowLeft aria-hidden="true" />
        {back.label}
      </Link>
    </div>
  );
}
