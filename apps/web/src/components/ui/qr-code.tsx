import { create } from 'qrcode';
import { MascotFigure } from '@/components/brand/mascot';

const QUIET_ZONE = 2;
const LOGO_RATIO = 0.2;

interface QrCodeProps {
  value: string;
  label: string;
  size?: number;
}

export function QrCode({ value, label, size = 220 }: QrCodeProps) {
  const { modules } = create(value, { errorCorrectionLevel: 'H' });
  const total = modules.size + QUIET_ZONE * 2;
  const logoSize = total * LOGO_RATIO;
  const logoStart = (total - logoSize) / 2;
  let path = '';
  for (let row = 0; row < modules.size; row += 1) {
    for (let column = 0; column < modules.size; column += 1) {
      if (modules.get(row, column)) path += `M${column + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
    }
  }
  return (
    <svg
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
    >
      <rect width={total} height={total} fill="#fff" />
      <path d={path} fill="#0b2a44" />
      <g shapeRendering="geometricPrecision">
        <circle cx={total / 2} cy={total / 2} r={logoSize / 2 + 0.8} fill="#fff" />
        <circle cx={total / 2} cy={total / 2} r={logoSize / 2} fill="#e6f4fb" />
        <svg x={logoStart} y={logoStart + logoSize * 0.06} width={logoSize} height={logoSize} viewBox="0 0 204 206">
          <MascotFigure />
        </svg>
      </g>
    </svg>
  );
}
