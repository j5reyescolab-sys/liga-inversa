import { TYPE_META } from '../domain/constants';
import type { CreatureType } from '../domain/types';

const hash = (s: string) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

/** Ilustración provisional procedural (original, sin relación con ninguna franquicia). */
export function CreatureArt({
  id,
  type,
  size = 96,
  className = '',
}: {
  id: string;
  type: CreatureType;
  size?: number;
  className?: string;
}) {
  const color = TYPE_META[type].color;
  const h = hash(id);
  const wide = 30 + (h % 8);
  const tall = 28 + ((h >> 3) % 8);
  const eye = 3 + ((h >> 5) % 3);
  const gid = `g-${id}`;
  const feature = (() => {
    switch (type) {
      case 'fuego':
        return <path d="M50 8 C58 22 66 26 58 38 C54 32 46 32 42 38 C34 26 46 22 50 8Z" fill="#ffd166" stroke={color} strokeWidth="2" />;
      case 'agua':
        return <path d="M30 40 L12 30 L20 52Z M70 40 L88 30 L80 52Z" fill={color} opacity=".85" />;
      case 'planta':
        return <path d="M50 30 C44 10 28 8 24 14 C30 24 40 30 50 30Z M50 30 C56 10 72 8 76 14 C70 24 60 30 50 30Z" fill="#86efac" stroke={color} strokeWidth="2" />;
      case 'electrico':
        return <path d="M54 4 L38 30 L50 30 L44 48 L66 22 L53 22Z" fill="#fff59d" stroke={color} strokeWidth="2" />;
      case 'roca':
        return <path d="M26 36 L34 14 L44 32 L52 10 L60 32 L72 16 L74 38Z" fill="#a8896a" stroke={color} strokeWidth="2" />;
      case 'sombra':
        return <path d="M30 34 C20 20 28 8 34 4 C34 16 42 20 40 32Z M70 34 C80 20 72 8 66 4 C66 16 58 20 60 32Z" fill="#6d4fd1" opacity=".9" />;
      case 'hielo':
        return <path d="M36 34 L30 10 L44 30 L50 4 L56 30 L70 10 L64 34Z" fill="#e0f7ff" stroke={color} strokeWidth="2" />;
      case 'aire':
        return <path d="M24 56 C4 44 6 26 18 24 C16 36 28 42 36 50Z M76 56 C96 44 94 26 82 24 C84 36 72 42 64 50Z" fill="#ccfbf1" stroke={color} strokeWidth="2" />;
    }
  })();
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label={type}>
      <defs>
        <radialGradient id={gid} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset="0.35" stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity=".55" />
        </radialGradient>
      </defs>
      {feature}
      <ellipse cx="50" cy="62" rx={wide} ry={tall} fill={`url(#${gid})`} stroke="rgba(0,0,0,.35)" strokeWidth="2" />
      <ellipse cx="50" cy="84" rx={wide * 0.55} ry="5" fill="rgba(0,0,0,.25)" />
      <circle cx="40" cy="58" r={eye + 3} fill="#fff" />
      <circle cx="60" cy="58" r={eye + 3} fill="#fff" />
      <circle cx="41" cy="59" r={eye} fill="#14142b" />
      <circle cx="61" cy="59" r={eye} fill="#14142b" />
      <path d="M43 72 Q50 78 57 72" stroke="#14142b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const SKINS = ['#f2c9a0', '#d9a066', '#a8734a', '#6f4a33'];

/** Retrato provisional procedural. */
export function Portrait({
  look,
  color,
  size = 80,
  className = '',
}: {
  look: { skin: number; hair: number; style: number };
  color: string;
  size?: number;
  className?: string;
}) {
  const skin = SKINS[look.skin % 4];
  const hair = `hsl(${look.hair} 55% 38%)`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label="retrato">
      <defs>
        <linearGradient id={`pb-${look.hair}-${look.style}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".9" />
          <stop offset="1" stopColor="#12152a" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="18" fill={`url(#pb-${look.hair}-${look.style})`} />
      <path d="M14 100 C14 74 30 68 50 68 C70 68 86 74 86 100Z" fill={color} opacity=".9" stroke="rgba(0,0,0,.3)" strokeWidth="2" />
      <rect x="44" y="58" width="12" height="14" fill={skin} />
      {look.style === 1 && <path d="M24 56 C14 80 24 90 30 90 L30 50Z M76 56 C86 80 76 90 70 90 L70 50Z" fill={hair} />}
      <ellipse cx="50" cy="44" rx="21" ry="24" fill={skin} stroke="rgba(0,0,0,.25)" strokeWidth="2" />
      <path
        d={look.style === 2 ? 'M26 40 C26 12 74 12 74 40 C64 28 36 28 26 40Z' : look.style === 3 ? 'M27 38 C24 8 76 8 73 38 L70 26 L58 32 L50 20 L42 32 L30 26Z' : 'M27 42 C24 14 76 14 73 42 C66 30 34 30 27 42Z'}
        fill={hair}
      />
      <circle cx="42" cy="46" r="2.6" fill="#14142b" />
      <circle cx="58" cy="46" r="2.6" fill="#14142b" />
      <path d="M43 56 Q50 61 57 56" stroke="#14142b" strokeWidth="2" fill="none" strokeLinecap="round" />
      {look.style === 3 && <rect x="35" y="41" width="30" height="8" rx="4" fill="none" stroke="#fbbf24" strokeWidth="2" />}
    </svg>
  );
}
