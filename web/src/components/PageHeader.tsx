import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import styles from './PageHeader.module.css';

interface Props {
  title: string;
  lead?: string;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
}

export function PageHeader({ title, lead, back, actions }: Props) {
  return (
    <div className={styles.wrap}>
      {back && (
        <Link href={back.href} className={styles.back}>
          <ArrowLeft aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className={styles.header}>
        <div className={styles.text}>
          <h1 className={styles.title}>{title}</h1>
          {lead && <p className={styles.lead}>{lead}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  );
}
