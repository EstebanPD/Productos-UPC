import Link from 'next/link';
import styles from './PageHeader.module.css';

interface Props {
  title: string;
  lead?: string;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
}

export function PageHeader({ title, lead, back, actions }: Props) {
  return (
    <>
      {back && (
        <Link href={back.href} className={styles.back}>
          <span aria-hidden="true">←</span> {back.label}
        </Link>
      )}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{title}</h1>
          {lead && <p className={styles.lead}>{lead}</p>}
        </div>
        {actions}
      </div>
    </>
  );
}
