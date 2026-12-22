import { kurimonByName } from '../data/catalog';
import { kuriImage } from '../data/kuridex';
import { STAGE_NAMES, TYPE_META } from '../domain/constants';
import type { Challenger, CreatureType, GameState } from '../domain/types';
import { Avatar } from './Avatar';
import { challengerAvatar, challengerColor } from './challengerLook';

const W = 1200;
const H = 900;
type Point = [number, number];

// El mundo son 9 zonas de 400x300 que se recorren en zigzag: abajo →, en medio ←, arriba →.
const ZONES: Point[] = [
  [0, 600], [400, 600], [800, 600],
  [800, 300], [400, 300], [0, 300],
  [0, 0], [400, 0], [800, 0],
];

/** Dónde está cada etapa: 8 pueblos con gimnasio, 4 paradas del Alto Mando y el castillo. */
const NODES: Point[] = [
  [185, 765], [600, 715], [1010, 765],
  [1000, 465], [600, 420], [200, 465],
  [200, 160], [590, 165],
  [855, 215], [990, 248], [1130, 212], [1115, 92], [990, 80],
];

/** Curva del camino entre la etapa k-1 y la k: punto de control para que no sea una línea recta. */
const BEND: Point[] = [
  [0, 0], [390, 830], [810, 650], [1130, 620], [800, 340], [400, 540], [70, 320], [395, 80],
  [740, 260], [915, 275], [1070, 275], [1175, 150], [1055, 40],
];

/** Punto del tramo que llega a la etapa k (t de 0 a 1). */
const along = (k: number, t: number): Point => {
  const [a, c, b] = [NODES[k - 1], BEND[k], NODES[k]];
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
};
const road = (k: number) => `M ${NODES[k - 1].join(' ')} Q ${BEND[k].join(' ')} ${NODES[k].join(' ')}`;

type Biome = 'bosque' | 'volcan' | 'agua' | 'rayos' | 'roca' | 'sombra' | 'hielo' | 'cielo';
const BIOME: Record<CreatureType, Biome> = {
  planta: 'bosque', bicho: 'bosque', hada: 'bosque', normal: 'bosque',
  fuego: 'volcan', dragon: 'volcan',
  agua: 'agua',
  electrico: 'rayos', acero: 'rayos',
  roca: 'roca', tierra: 'roca', lucha: 'roca',
  fantasma: 'sombra', siniestro: 'sombra', veneno: 'sombra', psiquico: 'sombra',
  hielo: 'hielo',
  volador: 'cielo',
};
const GROUND: Record<Biome, [string, string]> = {
  bosque: ['#9fd88a', '#86c871'],
  volcan: ['#e8a47a', '#d98a5f'],
  agua: ['#9fd4f2', '#86c3e8'],
  rayos: ['#f5e28a', '#ead36b'],
  roca: ['#d3bd9a', '#c2a981'],
  sombra: ['#a79bc4', '#948ab2'],
  hielo: ['#e3f4fb', '#cbe9f6'],
  cielo: ['#cfe8ff', '#b7d9fb'],
};

/** Adornos del paisaje, en huecos que no pisan el pueblo ni los caminos. */
const SPOTS: Point[] = [[48, 62], [112, 40], [342, 56], [368, 118], [40, 250], [300, 262], [356, 232], [82, 112]];

function Decor({ biome, i }: { biome: Biome; i: number }) {
  const big = i % 3 === 0 ? 1.25 : 1;
  switch (biome) {
    case 'bosque':
      return (<g transform={`scale(${big})`}><rect x="-4" y="6" width="8" height="14" fill="#8a5a34" /><circle cy="-4" r="17" fill="#2f8f4e" /><circle cx="-7" cy="-10" r="9" fill="#46ab63" />{i % 2 === 0 && <circle cx="7" cy="-2" r="3" fill="#ffd34d" />}</g>);
    case 'volcan':
      return i % 2 === 0
        ? (<g transform={`scale(${big})`}><path d="M-28 20 L-9 -18 L9 -18 L28 20Z" fill="#7a3f2c" /><path d="M-9 -18 L-3 -6 L3 -14 L9 -18Z" fill="#ff7a2f" /><circle cy="-28" r="6" fill="#fff" opacity=".6" /></g>)
        : (<g><ellipse rx="22" ry="10" fill="#c2451d" /><ellipse rx="13" ry="5" fill="#ff9b3d" /></g>);
    case 'agua':
      return (<g transform={`scale(${big})`}><path d="M-24 0 q6 -8 12 0 t12 0 t12 0 t12 0" fill="none" stroke="#2f80b8" strokeWidth="3" strokeLinecap="round" />{i % 3 === 1 && <path d="M-6 14 l14 -6 v12Z" fill="#f0784a" />}</g>);
    case 'rayos':
      return i % 2 === 0
        ? (<g transform={`scale(${big})`}><path d="M-10 22 L-4 -22 L4 -22 L10 22 M-8 6 H8 M-6 -8 H6" stroke="#6b5b2a" strokeWidth="3" fill="none" /><circle cy="-24" r="4" fill="#ffe34d" /></g>)
        : <path d="M4 -20 L-10 4 H0 L-6 22 L12 -4 H2Z" fill="#ffb200" stroke="#7a5200" strokeWidth="1.5" />;
    case 'roca':
      return (<g transform={`scale(${big})`}><path d="M-26 18 L-8 -20 L4 -2 L12 -12 L28 18Z" fill="#8d7357" /><path d="M-8 -20 L-14 -6 L-6 -10 L-1 -8Z" fill="#efe6d8" /></g>);
    case 'sombra':
      return i % 2 === 0
        ? (<g transform={`scale(${big})`}><path d="M0 22 V-14 M0 -2 L-14 -16 M0 -8 L13 -20" stroke="#3d2f52" strokeWidth="4" fill="none" strokeLinecap="round" /></g>)
        : (<g><path d="M-10 16 V-4 Q0 -18 10 -4 V16Z" fill="#6f6788" /><path d="M0 -6 V8 M-5 -1 H5" stroke="#d8d2ea" strokeWidth="2" /></g>);
    case 'hielo':
      return (<g transform={`scale(${big})`}><path d="M-12 18 L-4 -16 L4 18Z" fill="#7cc7e8" /><path d="M0 18 L10 -8 L18 18Z" fill="#a9def3" /><path d="M-22 18 L-15 2 L-8 18Z" fill="#fff" /></g>);
    case 'cielo':
      return (<g transform={`scale(${big})`} fill="#fff"><circle cx="-12" r="11" /><circle cy="-7" r="15" /><circle cx="14" r="11" /><rect x="-14" width="30" height="11" /></g>);
  }
}

function House({ x, y, roof, s = 1 }: { x: number; y: number; roof: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-13" y="-4" width="26" height="20" fill="#fdf6e8" stroke="#5b4636" strokeWidth="1.5" />
      <path d="M-18 -3 L0 -20 L18 -3Z" fill={roof} stroke="#5b4636" strokeWidth="1.5" />
      <rect x="-4" y="5" width="8" height="11" fill="#8a5a34" />
    </g>
  );
}

function Sign({ x, y, title, sub, color }: { x: number; y: number; title: string; sub: string; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-92" y="0" width="184" height="40" rx="10" fill="#14172b" stroke={color} strokeWidth="3" />
      <text y="17" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">{title}</text>
      <text y="32" textAnchor="middle" fontSize="11" fill="#b9c0e0">{sub}</text>
    </g>
  );
}

/** Dónde se planta cada aspirante (los pies), repartiendo a los que coinciden en el mismo sitio. */
function challengerSpots(list: Challenger[]): Point[] {
  const placed: Point[] = [];
  const free = ([x, y]: Point) => x >= 32 && x <= W - 32 && placed.every(([px, py]) => Math.abs(px - x) >= 64 || Math.abs(py - y) >= 100);
  for (const c of list) {
    const k = Math.min(c.stage, 12);
    const crossing = c.status === 'cruzando' && k >= 1;
    const [bx, by] = crossing ? along(k, 0.52) : NODES[k];
    const y = Math.max(100, by - (k < 8 && !crossing ? 58 : 22));
    // Si el sitio está ocupado, se pone al lado: derecha, izquierda, más a la derecha...
    const x = [0, 66, -66, 132, -132, 198, -198, 264, -264].map((d) => bx + d).find((v) => free([v, y])) ?? bx;
    placed.push([x, y]);
  }
  return placed;
}

/** El muñequito de un aspirante: cuerpo entero, con su color y su nombre. El origen son los pies. */
function Walker({ c, selected, onClick }: { c: Challenger; selected: boolean; onClick: () => void }) {
  const color = challengerColor(c);
  const busy = c.status === 'combatiendo' || c.status === 'adaptando';
  const name = c.name.split(' ')[0];
  return (
    <g className="cursor-pointer" onClick={onClick}>
      <title>{`${c.name} — ${STAGE_NAMES[Math.min(c.stage, 12)]} (${c.status})`}</title>
      <ellipse rx="22" ry="7" fill="#000" opacity=".3" />
      {selected && <ellipse rx="36" ry="13" fill="none" stroke="#fbbf24" strokeWidth="5" className="animate-pulse" />}
      <g className={busy ? 'anim-float' : ''}>
        {/* Piernas y pies */}
        <path d="M-9 -22 V-4 M9 -22 V-4" stroke="#1f2937" strokeWidth="9" strokeLinecap="round" />
        <path d="M-14 -2 H-7 M7 -2 H14" stroke="#111" strokeWidth="6" strokeLinecap="round" />
        {/* Cabeza y cuerpo */}
        <rect x="-25" y="-79" width="50" height="60" rx="13" fill="#fff" stroke={color} strokeWidth="4" />
        <g transform="translate(-23 -77)">
          <Avatar cfg={challengerAvatar(c)} size={46} rounded={24} />
        </g>
        {busy && <text x="24" y="-72" textAnchor="middle" fontSize="22">{c.status === 'combatiendo' ? '⚔️' : '🧠'}</text>}
      </g>
      <rect x="-30" y="-96" width="60" height="17" rx="8" fill={color} stroke="#fff" strokeWidth="2" />
      <text y="-83.5" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">{name}</text>
    </g>
  );
}

export function WorldMap({ s, onStage, onSegment, selected, onChallenger }: { s: GameState; onStage: (stage: number) => void; onSegment: (seg: number) => void; selected: string | null; onChallenger: (id: string) => void }) {
  const spots = challengerSpots(s.challengers);
  const guardOf = (k: number) => s.creatures.find((c) => c.status === 'guarding' && c.guardSegment === k);

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[760px] rounded-xl" role="img" aria-label="Mapa de la Liga por zonas">
        {/* Zonas */}
        {ZONES.map(([zx, zy], z) => {
          const gym = s.gyms[z];
          const biome: Biome = gym ? BIOME[gym.type] : 'hielo';
          const [c1, c2] = gym ? GROUND[biome] : ['#ded6c4', '#cfc5ae'];
          return (
            <g key={z} transform={`translate(${zx} ${zy})`}>
              <rect width="400" height="300" fill={c1} />
              <ellipse cx={z % 2 ? 110 : 290} cy="235" rx="150" ry="55" fill={c2} />
              <ellipse cx={z % 2 ? 320 : 90} cy="55" rx="110" ry="42" fill={c2} />
              {gym ? (
                <>
                  {SPOTS.map(([x, y], i) => (<g key={i} transform={`translate(${x} ${y})`}><Decor biome={biome} i={i + z} /></g>))}
                  <text x="14" y="290" fontSize="12" fontWeight="800" fill="#1f2937" opacity=".65">ZONA {z + 1}</text>
                </>
              ) : (
                <text x="14" y="24" fontSize="13" fontWeight="800" fill="#4b4436">MESETA DE LA LIGA</text>
              )}
              <rect width="400" height="300" fill="none" stroke="#3f3a2c" strokeOpacity=".35" strokeWidth="3" strokeDasharray="10 8" />
            </g>
          );
        })}

        {/* Río entre los pueblos 7 y 8: se cruza en barco */}
        <path d="M 395 0 C 350 80 450 160 390 300" fill="none" stroke="#4aa3d8" strokeWidth="46" strokeLinecap="round" />
        <path d="M 395 0 C 350 80 450 160 390 300" fill="none" stroke="#8fd0f0" strokeWidth="14" strokeDasharray="18 22" strokeLinecap="round" />

        {/* Caminos */}
        {Array.from({ length: 12 }, (_, i) => i + 1).map((k) => (
          <g key={k}>
            <path d={road(k)} fill="none" stroke="#7a5c3a" strokeWidth={k === 7 ? 0 : 22} strokeLinecap="round" />
            <path d={road(k)} fill="none" stroke={k === 7 ? '#1d4e79' : '#e6cf9f'} strokeWidth={k === 7 ? 4 : 15} strokeDasharray={k === 7 ? '12 10' : undefined} strokeLinecap="round" />
          </g>
        ))}
        <g transform={`translate(${along(7, 0.7).join(' ')})`}>
          <path d="M-20 4 H20 L12 18 H-12Z" fill="#8a5a34" stroke="#3b2817" strokeWidth="2" />
          <path d="M0 3 V-22 L17 -2Z" fill="#fff" stroke="#3b2817" strokeWidth="2" />
        </g>

        {/* Pueblos con su gimnasio */}
        {s.gyms.map((g, i) => {
          const [x, y] = NODES[i];
          const color = TYPE_META[g.type].color;
          return (
            <g key={g.id} className="map-town cursor-pointer" onClick={() => onStage(i)}>
              <title>{`Entrar en ${g.name}`}</title>
              <ellipse cx={x} cy={y + 12} rx="88" ry="34" fill="#f4e6c4" opacity=".9" />
              <House x={x - 66} y={y - 4} roof="#d9534f" s={0.95} />
              <House x={x + 68} y={y + 2} roof="#4a7fd0" s={0.9} />
              {/* Gimnasio */}
              <rect x={x - 36} y={y - 34} width="72" height="50" fill="#fdfdfb" stroke="#2b2f45" strokeWidth="3" />
              <path d={`M ${x - 46} ${y - 32} L ${x} ${y - 66} L ${x + 46} ${y - 32} Z`} fill={color} stroke="#2b2f45" strokeWidth="3" strokeLinejoin="round" />
              <rect x={x - 10} y={y - 8} width="20" height="24" rx="8" fill="#2b2f45" />
              <circle cx={x} cy={y - 43} r="12" fill="#fff" stroke="#2b2f45" strokeWidth="2" />
              <text x={x} y={y - 38} textAnchor="middle" fontSize="14">{TYPE_META[g.type].icon}</text>
              {Array.from({ length: g.fortification }, (_, w) => (
                <g key={w} transform={`translate(${x - 58 - w * 13} ${y + 2})`}><rect width="11" height="18" fill="#a8896a" stroke="#3b2817" strokeWidth="1.5" /><path d="M0 0 v-5 h4 v5 M7 0 v-5 h4 v5" fill="#a8896a" stroke="#3b2817" strokeWidth="1.5" /></g>
              ))}
              <Sign x={x} y={y + 26} title={g.name} sub={`Gimnasio ${g.number} · Nv. ${g.level}`} color={color} />
            </g>
          );
        })}

        {/* Alto Mando y Campeón */}
        <g className="map-town cursor-pointer" onClick={() => onStage(12)}>
          <title>Ver el Alto Mando y el Campeón</title>
          <path d="M 940 92 V 40 h16 v12 h14 V 40 h20 v12 h14 V 40 h16 v52 Z" fill="#cfd3de" stroke="#2b2f45" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 990 40 V 10 l26 9 -26 9" fill="#fbbf24" stroke="#2b2f45" strokeWidth="2" />
          <text x="990" y="84" textAnchor="middle" fontSize="22">👑</text>
          <Sign x={900} y={100} title="Campeón" sub={`Nivel ${s.champion.level}`} color="#fbbf24" />
        </g>
        {[8, 9, 10, 11].map((st) => {
          const [x, y] = NODES[st];
          const e = s.elite[st - 8];
          return (
            <g key={st} className="map-town cursor-pointer" onClick={() => onStage(st)}>
              <title>{`Alto Mando ${st - 7}: ${e.name}`}</title>
              <circle cx={x} cy={y} r="24" fill={TYPE_META[e.type].color} stroke="#2b2f45" strokeWidth="3" />
              <text x={x} y={y + 7} textAnchor="middle" fontSize="20">{TYPE_META[e.type].icon}</text>
              <rect x={x - 30} y={y + 24} width="60" height="19" rx="6" fill="#14172b" />
              <text x={x} y={y + 38} textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">Mando {st - 7}</text>
            </g>
          );
        })}

        {/* Mini combates a mitad de camino */}
        {Array.from({ length: 12 }, (_, i) => i + 1).map((k) => {
          const [x, y] = along(k, k === 7 ? 0.38 : k >= 8 ? 0.5 : 0.52);
          const g = guardOf(k);
          const art = g ? kurimonByName(g.name) : undefined;
          const r = k >= 8 ? 17 : 27;
          return (
            <g key={k} className="map-town cursor-pointer" onClick={() => onSegment(k)}>
              <title>{g ? `Mini combate: ${g.name}` : 'Tramo sin guardián'}</title>
              <circle cx={x} cy={y} r={r} fill="#fff" stroke={g ? TYPE_META[g.type].color : '#6b7280'} strokeWidth="4" strokeDasharray={g ? undefined : '5 4'} />
              {art ? (
                <image href={kuriImage(art.no)} x={x - r + 4} y={y - r + 4} width={(r - 4) * 2} height={(r - 4) * 2} preserveAspectRatio="xMidYMid meet" />
              ) : (
                <text x={x} y={y + 7} textAnchor="middle" fontSize="20" fill="#6b7280">{g ? TYPE_META[g.type].icon : '+'}</text>
              )}
            </g>
          );
        })}

        {/* Aspirantes (encima de todo) */}
        {s.challengers.map((c, i) => {
          const [x, y] = spots[i];
          return (
            <g key={c.id} data-challenger={c.id} style={{ transform: `translate(${x}px, ${y}px)`, transition: 'transform .8s' }}>
              <Walker c={c} selected={selected === c.id} onClick={() => onChallenger(c.id)} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
