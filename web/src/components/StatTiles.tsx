import { CalendarClock, FolderTree, Layers, Package } from 'lucide-react';
import { toneFor } from '@/lib/tone';
import styles from './StatTiles.module.css';

interface CategoryShare {
  code: string;
  name: string | null;
  count: number;
}

interface Props {
  total: number;
  categories: CategoryShare[];
  subcategoryCount: number;
  recentCount: number;
}

const fmt = (n: number) => n.toLocaleString('es');

/** Resumen del catálogo en formato bento arriba del listado. */
export function StatTiles({ total, categories, subcategoryCount, recentCount }: Props) {
  const shares = [...categories].filter((c) => c.count > 0).sort((a, b) => b.count - a.count);
  const recentPct = total ? Math.round((recentCount / total) * 100) : 0;

  return (
    <section className={styles.bento} aria-label="Resumen del catálogo">
      <article className={`${styles.tile} ${styles.hero}`}>
        <header className={styles.head}>
          <span className={styles.icon} aria-hidden="true">
            <Package />
          </span>
          <h2 className={styles.label}>Productos</h2>
        </header>
        <p className={styles.big}>{fmt(total)}</p>
        {shares.length > 0 && (
          <>
            <div className={styles.bar} role="img" aria-label="Productos por categoría">
              {shares.map((c) => (
                <span
                  key={c.code}
                  className={styles.segment}
                  data-tone={toneFor(c.code)}
                  style={{ flexGrow: c.count }}
                  title={`${c.code}: ${c.count}`}
                />
              ))}
            </div>
            <ul className={styles.legend}>
              {shares.map((c) => (
                <li key={c.code}>
                  <span className={styles.dot} data-tone={toneFor(c.code)} aria-hidden="true" />
                  <span className={styles.legendName} translate="no" title={c.name ?? undefined}>
                    {c.code}
                  </span>
                  <span className={styles.legendValue}>{fmt(c.count)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </article>

      <article className={styles.tile}>
        <header className={styles.head}>
          <span className={styles.icon} aria-hidden="true">
            <FolderTree />
          </span>
          <h2 className={styles.label}>Categorías</h2>
        </header>
        <p className={styles.value}>{fmt(categories.length)}</p>
      </article>

      <article className={styles.tile}>
        <header className={styles.head}>
          <span className={styles.icon} aria-hidden="true">
            <Layers />
          </span>
          <h2 className={styles.label}>SubCategorías</h2>
        </header>
        <p className={styles.value}>{fmt(subcategoryCount)}</p>
      </article>

      <article className={`${styles.tile} ${styles.wide}`}>
        <header className={styles.head}>
          <span className={styles.icon} aria-hidden="true">
            <CalendarClock />
          </span>
          <h2 className={styles.label}>Modificados</h2>
          <span className={styles.hint}>últimos 30 días</span>
        </header>
        <div className={styles.recent}>
          <p className={styles.value}>{fmt(recentCount)}</p>
          <div className={styles.meter}>
            <div className={styles.track} aria-hidden="true">
              <span style={{ width: `${recentPct}%` }} />
            </div>
            <span className={styles.meterText}>{recentPct}% del catálogo</span>
          </div>
        </div>
      </article>
    </section>
  );
}
