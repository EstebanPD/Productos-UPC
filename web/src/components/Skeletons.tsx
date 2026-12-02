/** Esqueletos de carga: reproducen la forma de cada pantalla mientras llegan los datos. */

const S = ({ w, h, r, style }: { w: number | string; h: number; r?: number; style?: React.CSSProperties }) => (
  <span className="skeleton" style={{ width: w, height: h, borderRadius: r, ...style }} />
);

const card: React.CSSProperties = {
  padding: '1.25rem',
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-lg)',
  boxShadow: 'var(--shadow-sm)',
};

function HeaderSkeleton({ actions = false }: { actions?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 32 }}>
      <div style={{ display: 'grid', gap: 12 }}>
        <S w={200} h={30} />
        <S w={360} h={14} />
      </div>
      {actions && (
        <div style={{ display: 'flex', gap: 8 }}>
          <S w={170} h={36} />
          <S w={140} h={36} />
        </div>
      )}
    </div>
  );
}

export function ProductListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando productos">
      <HeaderSkeleton actions />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gridTemplateRows: 'auto auto',
          gap: 16,
          marginBottom: 32,
        }}
      >
        <div style={{ ...card, gridColumn: 'span 2', gridRow: 'span 2', display: 'grid', gap: 20, alignContent: 'start' }}>
          <S w={110} h={28} />
          <S w={120} h={44} />
          <S w="100%" h={8} r={999} />
          <S w="70%" h={12} />
        </div>
        {[0, 1].map((i) => (
          <div key={i} style={{ ...card, display: 'grid', gap: 16 }}>
            <S w={110} h={28} />
            <S w={50} h={32} />
          </div>
        ))}
        <div style={{ ...card, gridColumn: 'span 2', display: 'grid', gap: 16 }}>
          <S w={130} h={28} />
          <S w={50} h={32} />
        </div>
      </div>
      <div style={{ ...card, padding: 0 }}>
        <div style={{ padding: '1rem 1.25rem', display: 'grid', gap: 16, borderBottom: '1px solid var(--border)' }}>
          <S w="100%" h={40} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.5fr 1.25fr', gap: 16 }}>
            {[0, 1, 2, 3].map((i) => (
              <S key={i} w="100%" h={36} />
            ))}
          </div>
        </div>
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            style={{
              display: 'grid',
              gridTemplateColumns: '32px 2fr 1fr 0.6fr 0.8fr 1.2fr 1.2fr',
              alignItems: 'center',
              gap: 16,
              padding: '12px 16px',
              borderTop: i ? '1px solid var(--border)' : undefined,
            }}
          >
            <S w={32} h={32} r={8} />
            <S w={`${60 + ((i * 17) % 35)}%`} h={14} />
            <S w={110} h={20} />
            <S w={44} h={22} r={999} />
            <S w={64} h={12} />
            <S w="80%" h={12} />
            <S w="80%" h={12} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando producto">
      <S w={130} h={16} style={{ marginBottom: 16 }} />
      <div
        style={{
          ...card,
          padding: '2rem',
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) 280px',
          gap: 40,
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'grid', gap: 16 }}>
          <S w={140} h={22} r={999} />
          <S w="80%" h={40} />
          <S w={190} h={28} r={999} />
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <S w={150} h={36} />
            <S w={160} h={36} />
          </div>
        </div>
        <S w="100%" h={110} r={10} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {[0, 1].map((i) => (
          <div key={i} style={{ ...card, display: 'grid', gap: 18 }}>
            <S w={140} h={28} />
            <S w="100%" h={14} />
            <S w="100%" h={14} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando">
      <HeaderSkeleton />
      <div style={{ display: 'grid', gap: 16, maxWidth: 920 }}>
        <div style={{ ...card, display: 'grid', gap: 16 }}>
          <S w={160} h={18} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 16 }}>
            <S w="100%" h={36} />
            <S w="100%" h={36} />
            <S w={130} h={36} />
          </div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ ...card, display: 'grid', gap: 14 }}>
            <S w="40%" h={18} />
            <S w="100%" h={12} />
            <S w="70%" h={12} />
          </div>
        ))}
      </div>
    </div>
  );
}
