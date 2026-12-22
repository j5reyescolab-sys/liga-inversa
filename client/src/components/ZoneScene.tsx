import type { Zone } from '../data/zones';

/** Ilustración original de una zona: cielo, suelo y un par de formas propias de su entorno. */
export function ZoneScene({ z, locked }: { z: Zone; locked?: boolean }) {
  const [sky, ground] = z.colors;
  const id = `zone-${z.id}`;
  return (
    <svg viewBox="0 0 320 90" className="block w-full" role="img" aria-label={z.env} style={{ filter: locked ? 'grayscale(1) brightness(.55)' : undefined }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky} /><stop offset="1" stopColor={ground} /></linearGradient></defs>
      <rect width="320" height="90" fill={`url(#${id})`} />
      <path d="M0 68 Q60 40 130 66 T320 58 V90 H0Z" fill={ground} />
      <path d="M0 80 Q90 62 190 80 T320 74 V90 H0Z" fill="#000" opacity=".18" />
      <text x="40" y="66" fontSize="30">{z.icon}</text>
      <text x="150" y="80" fontSize="20" opacity=".8">{z.icon}</text>
      <text x="240" y="62" fontSize="40">{z.icon}</text>
    </svg>
  );
}
