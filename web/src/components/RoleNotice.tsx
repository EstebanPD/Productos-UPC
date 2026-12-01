import Link from 'next/link';

interface Props {
  title: string;
  message: string;
  back: { href: string; label: string };
}

/** Aviso para cuando un usuario entra por URL a una acción que su rol no permite. */
export function RoleNotice({ title, message, back }: Props) {
  return (
    <div className="notice notice-warning" role="alert" style={{ display: 'grid', gap: '0.75rem', maxWidth: '60ch' }}>
      <div>
        <h1 style={{ fontSize: 'var(--step-2)', color: 'var(--ink)' }}>{title}</h1>
        <p style={{ marginTop: '0.375rem' }}>{message}</p>
      </div>
      <div>
        <Link href={back.href} className="btn btn-secondary">
          {back.label}
        </Link>
      </div>
    </div>
  );
}
