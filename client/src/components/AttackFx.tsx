// Ataques animados: cada tipo tiene su proyectil, su color y su forma de moverse.
// Un Kurimon de dos tipos lanza los dos mezclados.
import type { CSSProperties, ReactNode } from 'react';
import type { CreatureType } from '../domain/types';

type Motion = 'fly' | 'wave' | 'spin' | 'zigzag' | 'pulse' | 'drop';

interface Fx {
  name: string;
  color: string;
  glow: string;
  motion: Motion;
  /** Tamaño en píxeles. */
  size: number;
  shape: ReactNode;
}

const INK = '#14112a';

export const ATTACK_FX: Record<CreatureType, Fx> = {
  normal: { name: 'Embestida', color: '#f1f0e6', glow: '#ffffff', motion: 'fly', size: 30, shape: <path d="M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z" fill="#fffdf2" stroke="#b9b6a0" /> },
  fuego: { name: 'Llamarada', color: '#ff7a1a', glow: '#ff3d00', motion: 'wave', size: 38, shape: <><path d="M12 1C15 7 21 9 20 15a8 8 0 1 1-16 0C4 11 7 10 8 6c2 2 2 4 4 4 1-3 0-6 0-9Z" fill="#ff5a12" /><path d="M12 10c2 3 4 4 4 7a4 4 0 1 1-8 0c0-3 3-4 4-7Z" fill="#ffd23f" /></> },
  agua: { name: 'Burbujas', color: '#3bb8ff', glow: '#1e88ff', motion: 'wave', size: 34, shape: <><circle cx="12" cy="12" r="10" fill="#5ecbff" fillOpacity=".55" stroke="#d8f4ff" strokeWidth="1.5" /><ellipse cx="8.5" cy="8" rx="3.2" ry="2" fill="#fff" transform="rotate(-35 8.5 8)" /></> },
  planta: { name: 'Hojas cortantes', color: '#4ade80', glow: '#16a34a', motion: 'spin', size: 32, shape: <><path d="M3 21C2 9 10 2 22 2c0 12-7 20-19 19Z" fill="#46c95f" stroke="#1c7a34" /><path d="M4 20 18 6" stroke="#d6ffd9" strokeWidth="1.4" /></> },
  electrico: { name: 'Rayo', color: '#ffe11a', glow: '#ffb300', motion: 'zigzag', size: 40, shape: <path d="M14 0 3 14h7l-2 10 13-15h-8l4-9Z" fill="#ffe634" stroke="#fff" strokeWidth="1" strokeLinejoin="round" /> },
  hielo: { name: 'Ventisca', color: '#b8efff', glow: '#63c9ff', motion: 'spin', size: 30, shape: <g stroke="#e8fbff" strokeWidth="2" strokeLinecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M12 6l-3-3m3 3 3-3m-3 15-3 3m3-3 3 3" /></g> },
  lucha: { name: 'Puños', color: '#ff6b4a', glow: '#d9381e', motion: 'fly', size: 36, shape: <><path d="M4 8c0-2 2-3 3-2 0-2 3-3 4-1 1-2 4-2 4 0 2-1 4 0 4 2v7c0 5-3 8-8 8s-7-3-7-7Z" fill="#e8573a" stroke={INK} strokeWidth="1.2" /><path d="M7 6v6M11 5v7M15 5v7M5 15c4-1 8 0 9 3" stroke={INK} strokeWidth="1" fill="none" /></> },
  veneno: { name: 'Ácido', color: '#c264d8', glow: '#8b1fb0', motion: 'drop', size: 30, shape: <><path d="M12 2c5 7 8 10 8 14a8 8 0 1 1-16 0c0-4 3-7 8-14Z" fill="#b14fd0" /><circle cx="9" cy="16" r="2.4" fill="#8ef05a" /><circle cx="14" cy="19" r="1.4" fill="#8ef05a" /></> },
  tierra: { name: 'Terremoto', color: '#d9a85b', glow: '#8a5a1f', motion: 'drop', size: 32, shape: <><path d="M3 15 7 6l8-3 6 8-3 9-10 1Z" fill="#b9803c" stroke="#5e3b14" /><path d="m7 6 5 6 9-1M12 12l-1 9" stroke="#e8c084" fill="none" /></> },
  volador: { name: 'Tornado', color: '#cfe0ff', glow: '#8fb0ff', motion: 'spin', size: 38, shape: <g fill="none" stroke="#e7efff" strokeWidth="2.4" strokeLinecap="round"><path d="M3 9c4-7 15-7 18 0" /><path d="M5 14c3-5 11-5 14 0" /><path d="M8 19c2-3 6-3 8 0" /></g> },
  psiquico: { name: 'Onda mental', color: '#ff7ac6', glow: '#e0309a', motion: 'pulse', size: 40, shape: <g fill="none" stroke="#ff8fd0" strokeWidth="1.8"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" stroke="#ffd0ec" /><circle cx="12" cy="12" r="2" fill="#fff" /></g> },
  bicho: { name: 'Enjambre', color: '#b5d83c', glow: '#6b8a12', motion: 'zigzag', size: 26, shape: <><ellipse cx="7" cy="9" rx="6" ry="3.5" fill="#fff" fillOpacity=".7" transform="rotate(-30 7 9)" /><ellipse cx="17" cy="9" rx="6" ry="3.5" fill="#fff" fillOpacity=".7" transform="rotate(30 17 9)" /><ellipse cx="12" cy="14" rx="5" ry="7" fill="#a6cc2c" stroke={INK} /><path d="M8 13h8M8 17h8" stroke={INK} strokeWidth="1.4" /></> },
  roca: { name: 'Avalancha', color: '#b8a06a', glow: '#6d5a2e', motion: 'drop', size: 38, shape: <><path d="M2 14 6 4l9-2 7 7-2 11-11 3Z" fill="#a08a5c" stroke="#453617" strokeWidth="1.2" /><path d="M6 4l5 7 11-2M11 11l-2 12" stroke="#d8c48e" fill="none" /></> },
  fantasma: { name: 'Almas errantes', color: '#a78bfa', glow: '#5b2fd0', motion: 'wave', size: 38, shape: <><path d="M12 2c6 0 9 4 9 10v10l-3-3-3 3-3-3-3 3-3-3-3 3V12C3 6 6 2 12 2Z" fill="#8f6ff0" fillOpacity=".85" /><circle cx="9" cy="10" r="2" fill="#fff" /><circle cx="15" cy="10" r="2" fill="#fff" /></> },
  dragon: { name: 'Aliento de dragón', color: '#7c6bff', glow: '#3b1fd6', motion: 'spin', size: 40, shape: <><circle cx="12" cy="12" r="8" fill="#6f5bf0" /><path d="M12 1c7 1 11 6 11 11-3-4-6-5-9-5M12 23C5 22 1 17 1 12c3 4 6 5 9 5" fill="none" stroke="#b7a9ff" strokeWidth="2.4" strokeLinecap="round" /><circle cx="12" cy="12" r="3.5" fill="#fff" /></> },
  siniestro: { name: 'Zarpazo sombrío', color: '#6b4f66', glow: '#2a0f2f', motion: 'fly', size: 44, shape: <g stroke="#3a1c3f" strokeWidth="3.4" strokeLinecap="round" fill="none"><path d="M3 4c8 3 14 9 17 17" /><path d="M8 2c7 3 11 8 14 14" /><path d="M2 10c5 2 9 6 11 12" /><path d="M5 5c6 3 11 8 14 14" stroke="#ff5d73" strokeWidth="1" /></g> },
  acero: { name: 'Metralla', color: '#b8cbda', glow: '#5f7a92', motion: 'spin', size: 30, shape: <path d="M10 1h4l1 4 3 1 4-2 2 4-3 3v2l3 3-2 4-4-2-3 2-1 3h-4l-1-3-3-2-4 2-2-4 3-3v-2L0 8l2-4 4 2 3-1Zm2 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" fill="#b9cbda" stroke="#47596b" fillRule="evenodd" /> },
  hada: { name: 'Destellos', color: '#ffa6d9', glow: '#ff4fb4', motion: 'pulse', size: 30, shape: <><path d="M12 1c1 7 4 10 11 11-7 1-10 4-11 11-1-7-4-10-11-11C8 11 11 8 12 1Z" fill="#ffb3de" stroke="#fff" /><circle cx="12" cy="12" r="2.4" fill="#fff" /></> },
};

/** "Llamarada", o "Avalancha y Hojas cortantes" si tiene dos tipos. */
export const attackName = (types: CreatureType[]) => types.map((t) => ATTACK_FX[t].name).join(' y ');

const PARTICLES = 12;

/**
 * Un ataque cruzando la arena desde un lado al otro, con su impacto.
 * `types` son los del ataque: el primero es el del golpe y el segundo, si lo hay, se mezcla.
 */
export function AttackFx({ types, from, dodged }: { types: CreatureType[]; from: 'left' | 'right'; dodged: boolean }) {
  const dir = from === 'left' ? 1 : -1;
  const start = from === 'left' ? 24 : 76;
  const target = from === 'left' ? 76 : 24;
  const lane = from === 'left' ? 46 : 66; // cada bando dispara a una altura para que se crucen sin taparse
  const main = ATTACK_FX[types[0]];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: PARTICLES }, (_, i) => {
        const fx = ATTACK_FX[types[i % types.length]];
        const spread = ((i * 37) % 23) - 11;
        const falls = fx.motion === 'drop';
        const size = fx.size * (0.75 + ((i * 13) % 7) / 12);
        const style = {
          '--x0': `${falls ? target - dir * 16 + spread : start}%`,
          '--y0': `${falls ? 4 : lane + spread * 0.5}%`,
          '--x1': `${dodged ? target + dir * 24 : target + spread * 0.55}%`,
          '--y1': `${dodged ? lane - 30 : lane + spread}%`,
          animationDelay: `calc(${i * 0.035}s * var(--f))`,
          width: size,
          height: size,
        } as CSSProperties;
        return (
          <span key={i} className="fx-particle" style={style}>
            <svg viewBox="0 0 24 24" className={`fx-${fx.motion}`} style={{ filter: `drop-shadow(0 0 6px ${fx.glow})`, transform: from === 'right' ? 'scaleX(-1)' : undefined }}>
              {fx.shape}
            </svg>
          </span>
        );
      })}
      {!dodged && (
        <span className="fx-impact" style={{ left: `${target}%`, top: `${lane}%`, background: `radial-gradient(circle, #fff 0 12%, ${main.color} 34%, ${main.glow}88 55%, transparent 70%)` }}>
          {types[1] && <span className="fx-ring" style={{ borderColor: ATTACK_FX[types[1]].color }} />}
        </span>
      )}
    </div>
  );
}
