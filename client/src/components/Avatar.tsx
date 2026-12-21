import type { ReactNode } from 'react';
import { SKINS } from '../domain/avatar';
import type { AvatarConfig } from '../domain/avatar';

/** Oscurece (<0) o aclara (>0) un color hex. Otros formatos se devuelven igual. */
function shade(hex: string, amt: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt))));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const INK = '#1a1426';
const EX = [40, 60]; // x de los ojos
const EY = 52;

function hairBack(style: number, c: string): ReactNode {
  switch (style) {
    case 2:
      return <path d="M24 50 C20 16 80 16 76 50 L81 98 L62 90 L38 90 L19 98Z" fill={c} />;
    case 3:
      return <path d="M70 38 C95 38 96 78 76 84 C84 68 80 54 72 50Z" fill={c} />;
    case 5:
      return <circle cx="50" cy="38" r="33" fill={c} />;
    case 7:
      return <path d="M23 52 C20 14 80 14 77 52 L78 76 L66 71 L34 71 L22 76Z" fill={c} />;
    default:
      return null;
  }
}

function hairFront(style: number, c: string): ReactNode {
  const cap = 'M26 50 C22 18 78 18 74 50 C70 38 60 33 50 33 C40 33 30 38 26 50Z';
  switch (style) {
    case 1:
    case 2:
    case 3:
      return <path d={cap} fill={c} />;
    case 4:
      return (<><path d={cap} fill={c} /><circle cx="50" cy="15" r="9" fill={c} /></>);
    case 5:
      return <path d="M26 48 C24 24 76 24 74 48 C68 38 60 36 50 36 C40 36 32 38 26 48Z" fill={c} />;
    case 6:
      return <path d="M26 50 L21 26 L35 33 L41 12 L52 31 L62 11 L66 33 L80 23 L74 50 C68 38 60 33 50 33 C40 33 32 38 26 50Z" fill={c} />;
    case 7:
      return <path d="M25 52 C22 16 78 16 75 52 C72 40 66 36 58 38 C48 42 36 40 25 52Z" fill={c} />;
    case 8:
      return <path d="M44 38 L41 6 L59 6 L56 38Z" fill={c} />;
    default:
      return null;
  }
}

function eyes(style: number, color: string): ReactNode {
  return EX.map((x) => {
    switch (style) {
      case 1:
        return (<g key={x}><ellipse cx={x} cy={EY} rx="5.2" ry="3.6" fill="#fff" /><circle cx={x} cy={EY} r="2.6" fill={color} /><circle cx={x} cy={EY} r="1.2" fill={INK} /></g>);
      case 2:
        return (<g key={x}><circle cx={x} cy={EY} r="6" fill="#fff" /><circle cx={x} cy={EY + 0.5} r="4.2" fill={color} /><circle cx={x} cy={EY + 0.5} r="2" fill={INK} /><circle cx={x - 1.5} cy={EY - 1.5} r="1.3" fill="#fff" /></g>);
      case 3:
        return (<g key={x}><ellipse cx={x} cy={EY + 0.5} rx="5" ry="2.3" fill="#fff" /><circle cx={x} cy={EY + 0.5} r="1.9" fill={color} /><path d={`M${x - 6} ${EY - 1.5} L${x + 6} ${EY - 1.5}`} stroke={INK} strokeWidth="1.6" /></g>);
      case 4:
        return <path key={x} d={`M${x - 5} ${EY + 2} Q${x} ${EY - 5} ${x + 5} ${EY + 2}`} stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />;
      default:
        return (<g key={x}><circle cx={x} cy={EY} r="4.6" fill="#fff" /><circle cx={x} cy={EY} r="2.8" fill={color} /><circle cx={x} cy={EY} r="1.3" fill={INK} /></g>);
    }
  });
}

function brows(style: number, c: string): ReactNode {
  const w = style === 1 ? 3.2 : 2;
  return EX.map((x, i) => {
    const d = style === 2
      ? `M${x - 6} ${EY - 6} Q${x} ${EY - 11} ${x + 6} ${EY - 6}`
      : i === 0 ? `M${x - 6} ${EY - 8} L${x + 5} ${EY - 8.8}` : `M${x - 5} ${EY - 8.8} L${x + 6} ${EY - 8}`;
    return <path key={x} d={d} stroke={c} strokeWidth={w} strokeLinecap="round" fill="none" />;
  });
}

function mouth(style: number): ReactNode {
  switch (style) {
    case 1: return <path d="M43 66 L57 66" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />;
    case 2: return <path d="M41 63 Q50 76 59 63Z" fill="#7a1f2e" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />;
    case 3: return <path d="M43 67 Q50 68 58 62" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />;
    case 4: return <path d="M43 68 Q50 62 57 68" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />;
    default: return <path d="M42 63 Q50 72 58 63" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />;
  }
}

function capeBack(neck: number, c: string): ReactNode {
  if (neck !== 4) return null;
  return <path d="M6 120 C4 90 26 80 50 80 C74 80 96 90 94 120Z" fill={shade(c, -0.35)} />;
}

function outfit(style: number, c: string): ReactNode {
  const body = 'M10 120 C10 92 28 84 50 84 C72 84 90 92 90 120Z';
  const dark = shade(c, -0.3);
  switch (style) {
    case 0:
      return (<><path d={body} fill={c} /><path d="M40 84 Q50 95 60 84" stroke={dark} strokeWidth="2" fill="none" /></>);
    case 1:
      return (<><path d={body} fill={c} /><path d="M41 84 L50 102 L59 84Z" fill="#f8fafc" /><path d="M41 84 L50 106 L33 88Z M59 84 L50 106 L67 88Z" fill={dark} /><circle cx="50" cy="108" r="1.6" fill="#fbbf24" /></>);
    case 2:
      return (<><path d={body} fill={c} /><path d="M30 88 Q50 104 70 88 L66 80 Q50 94 34 80Z" fill={dark} /><path d="M46 96 L46 108 M54 96 L54 108" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" /></>);
    case 3:
      return (<><path d={body} fill="#2b2f3a" /><path d="M40 84 L50 104 L60 84Z" fill="#f8fafc" /><path d="M48 90 L52 90 L53 108 L50 112 L47 108Z" fill={c} /><path d="M40 84 L47 110 L30 92Z M60 84 L53 110 L70 92Z" fill="#1c1f27" /></>);
    case 4:
      return (<><path d={body} fill="#aab4c0" /><path d="M10 120 C10 98 14 90 28 86 L28 120Z M90 120 C90 98 86 90 72 86 L72 120Z" fill={c} /><circle cx="19" cy="94" r="9" fill={c} /><circle cx="81" cy="94" r="9" fill={c} /><path d="M50 84 L50 120" stroke="#6b7684" strokeWidth="1.6" /><path d="M34 100 L66 100" stroke="#6b7684" strokeWidth="1.6" /></>);
    case 5:
      return (<><path d={body} fill={c} /><path d="M34 84 L40 74 L50 88 L60 74 L66 84 L60 120 L40 120Z" fill={dark} /><path d="M50 88 L50 120" stroke={shade(c, 0.4)} strokeWidth="1.5" /><circle cx="46" cy="100" r="1.6" fill="#fbbf24" /><circle cx="46" cy="110" r="1.6" fill="#fbbf24" /></>);
    default:
      return (<><path d={body} fill={c} /><path d="M18 120 C18 100 24 92 32 88 M82 120 C82 100 76 92 68 88" stroke="#f8fafc" strokeWidth="3" fill="none" /><path d="M42 84 Q50 92 58 84" stroke="#f8fafc" strokeWidth="2.4" fill="none" /></>);
  }
}

function neckItem(neck: number, c: string): ReactNode {
  switch (neck) {
    case 1:
      return (<><path d="M34 82 Q50 98 66 82 L68 90 Q50 106 32 90Z" fill="#ef4444" /><path d="M58 94 L66 116 L56 114 L52 98Z" fill="#dc2626" /></>);
    case 2:
      return (<><path d="M38 84 L50 106 L62 84" stroke="#fbbf24" strokeWidth="1.6" fill="none" /><circle cx="50" cy="108" r="5" fill="#fbbf24" stroke="#b45309" strokeWidth="1.2" /></>);
    case 3:
      return (<><path d="M50 90 L38 84 L38 96Z M50 90 L62 84 L62 96Z" fill="#ef4444" /><circle cx="50" cy="90" r="2.6" fill="#b91c1c" /></>);
    case 4:
      return (<><path d="M36 82 Q50 90 64 82" stroke={shade(c, -0.45)} strokeWidth="5" fill="none" /><circle cx="50" cy="88" r="3" fill="#fbbf24" stroke="#b45309" strokeWidth="1" /></>);
    default:
      return null;
  }
}

function headItem(head: number, hair: string): ReactNode {
  switch (head) {
    case 1:
      return (<><path d="M26 40 C25 12 75 12 74 40Z" fill="#ef4444" /><path d="M26 40 L80 40 C88 40 90 46 82 47 L26 46Z" fill="#b91c1c" /><circle cx="50" cy="14" r="2.5" fill="#fff" /></>);
    case 2:
      return (<><path d="M25 42 C21 10 79 10 75 42Z" fill="#6366f1" /><rect x="24" y="36" width="52" height="8" rx="3" fill="#4338ca" /><circle cx="50" cy="9" r="4" fill="#e0e7ff" /></>);
    case 3:
      return (<><ellipse cx="50" cy="35" rx="34" ry="7" fill="#7c4a21" /><path d="M33 35 C33 8 67 8 67 35Z" fill="#92602c" /><rect x="33" y="29" width="34" height="5" fill="#451a03" /></>);
    case 4:
      return (<><path d="M25 40 C38 28 62 28 75 40" stroke="#f472b6" strokeWidth="4" fill="none" strokeLinecap="round" /><circle cx="50" cy="31" r="3.2" fill="#fde047" stroke="#a16207" strokeWidth="1" /></>);
    case 5:
      return (<><path d="M28 36 L28 14 L38 26 L50 8 L62 26 L72 14 L72 36Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" strokeLinejoin="round" /><circle cx="50" cy="28" r="2.8" fill="#ef4444" /><circle cx="35" cy="30" r="2" fill="#3b82f6" /><circle cx="65" cy="30" r="2" fill="#22c55e" /></>);
    case 6:
      return (<><path d="M26 52 C22 8 78 8 74 52" stroke="#374151" strokeWidth="4" fill="none" strokeLinecap="round" /><rect x="20" y="46" width="9" height="16" rx="4" fill="#ef4444" /><rect x="71" y="46" width="9" height="16" rx="4" fill="#ef4444" /></>);
    default:
      void hair;
      return null;
  }
}

function faceItem(face: number): ReactNode {
  switch (face) {
    case 1:
      return (<g stroke={INK} strokeWidth="1.8" fill="rgba(180,220,255,.25)"><circle cx="40" cy={EY} r="8" /><circle cx="60" cy={EY} r="8" /><path d="M48 52 L52 52" /><path d="M32 51 L27 49 M68 51 L73 49" /></g>);
    case 2:
      return (<g><path d="M31 47 L49 47 L47 58 C45 60 35 60 33 58Z M51 47 L69 47 L67 58 C65 60 55 60 53 58Z" fill="#111827" /><path d="M48 49 L52 49" stroke="#111827" strokeWidth="2" /><path d="M34 49 L40 48" stroke="#9ca3af" strokeWidth="1.2" /></g>);
    case 3:
      return (<g><path d="M22 36 L78 62" stroke="#111827" strokeWidth="1.8" /><ellipse cx="60" cy={EY} rx="7" ry="6" fill="#111827" /></g>);
    case 4:
      return (<g fill="#b9794a" opacity=".7">{[[35, 60], [39, 62], [43, 60], [57, 60], [61, 62], [65, 60]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1" />)}</g>);
    case 5:
      return <path d="M32 40 L42 56 M34 40 L44 56" stroke="#b4474d" strokeWidth="1.6" strokeLinecap="round" />;
    default:
      return null;
  }
}

/** Personaje procedural (original). `ring` añade un borde del color indicado. */
export function Avatar({ cfg, size = 96, className = '', rounded = 18, ring, square = false }: { cfg: AvatarConfig; size?: number; className?: string; rounded?: number; ring?: string; square?: boolean }) {
  const skin = SKINS[cfg.skin % SKINS.length] ?? SKINS[1];
  const skinDark = shade(skin, -0.18);
  const brow = shade(cfg.hairColor, -0.2);
  return (
    <svg viewBox={square ? '0 6 100 100' : '0 0 100 120'} width={size} height={square ? size : size * 1.2} className={className} role="img" aria-label="personaje">
      <defs>
        <clipPath id={`clip-${size}-${rounded}-${square ? 's' : 'f'}`}><rect width="100" height="120" rx={rounded} /></clipPath>
      </defs>
      <g clipPath={`url(#clip-${size}-${rounded}-${square ? 's' : 'f'})`}>
        <rect width="100" height="120" fill={cfg.bg} />
        <circle cx="50" cy="52" r="46" fill="rgba(255,255,255,.07)" />
        {hairBack(cfg.hairStyle, cfg.hairColor)}
        {capeBack(cfg.neck, cfg.outfitColor)}
        {outfit(cfg.outfit, cfg.outfitColor)}
        <rect x="43" y="68" width="14" height="20" fill={skinDark} />
        {neckItem(cfg.neck, cfg.outfitColor)}
        <circle cx="28.5" cy="54" r="4.2" fill={skin} /><circle cx="71.5" cy="54" r="4.2" fill={skin} />
        <ellipse cx="50" cy="50" rx="22" ry="26" fill={skin} />
        <path d="M49 56 Q52 60 50 61" stroke={skinDark} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {eyes(cfg.eyeStyle, cfg.eyeColor)}
        {brows(cfg.brows, brow)}
        {mouth(cfg.mouth)}
        {hairFront(cfg.hairStyle, cfg.hairColor)}
        {faceItem(cfg.face)}
        {headItem(cfg.head, cfg.hairColor)}
      </g>
      {ring && <rect x="1" y="1" width="98" height="118" rx={rounded} fill="none" stroke={ring} strokeWidth="2" />}
    </svg>
  );
}
