import styles from './StatTiles.module.css';

interface Stat {
  label: string;
  value: number;
  hint?: string;
}

/** Resumen rápido del catálogo arriba del listado. */
export function StatTiles({ stats }: { stats: Stat[] }) {
  return (
    <dl className={styles.tiles}>
      {stats.map((s) => (
        <div key={s.label} className={styles.tile}>
          <dt>{s.label}</dt>
          <dd className="tabular">{s.value.toLocaleString('es')}</dd>
          {s.hint && <p className={styles.hint}>{s.hint}</p>}
        </div>
      ))}
    </dl>
  );
}
