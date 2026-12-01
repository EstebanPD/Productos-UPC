import { upcModules } from '@/lib/upc';

interface Props {
  upc: string;
  height?: number;
  className?: string;
}

/**
 * Dibuja el código de barras UPC-A real del producto (95 módulos) en SVG.
 * Las barras de guarda (inicio, centro y fin) son más largas, como en una etiqueta impresa.
 */
export function Barcode({ upc, height = 72, className }: Props) {
  const modules = upcModules(upc);
  const guard = (i: number) => i < 3 || (i >= 45 && i < 50) || i >= 92;
  const digits = upc.split('');
  const textY = height + 12;

  return (
    <svg
      className={className}
      viewBox={`-9 0 113 ${height + 16}`}
      role="img"
      aria-label={`Código de barras UPC ${upc}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {modules.split('').map((bit, i) =>
        bit === '1' ? (
          <rect key={i} x={i} y={0} width={1} height={guard(i) ? height + 6 : height} fill="currentColor" />
        ) : null,
      )}
      <g fontSize="9" fill="currentColor" textAnchor="middle" style={{ fontVariantNumeric: 'tabular-nums' }}>
        <text x={-5} y={textY}>{digits[0]}</text>
        {digits.slice(1, 6).map((d, i) => (
          <text key={`l${i}`} x={10 + 7 * (i + 1) + 3.5 - 7} y={textY}>{d}</text>
        ))}
        {digits.slice(6, 11).map((d, i) => (
          <text key={`r${i}`} x={50 + 7 * i + 3.5} y={textY}>{d}</text>
        ))}
        <text x={100} y={textY}>{digits[11]}</text>
      </g>
    </svg>
  );
}
