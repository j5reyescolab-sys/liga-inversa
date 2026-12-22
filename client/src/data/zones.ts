// Zonas de exploración. Para mover un Kurimon de sitio basta con OVERRIDES: nada más guarda ubicaciones.
import type { CreatureType, Rarity } from '../domain/types';
import { CATALOG } from './catalog';
import type { CatalogEntry } from './catalog';

export interface Zone {
  id: string;
  /** 1-9: dificultad y orden en que se abren. */
  tier: number;
  name: string;
  env: string;
  icon: string;
  desc: string;
  /** Cielo y suelo de la ilustración. */
  colors: [string, string];
  types: CreatureType[];
  /** Nivel con el que llega lo capturado aquí. */
  level: number;
  cost: number;
  /** Ciclos (2 s) que dura una exploración. */
  ticks: number;
}

const Z = (tier: number, id: string, name: string, env: string, icon: string, desc: string, colors: [string, string], types: CreatureType[], level: number, cost: number, ticks: number): Zone =>
  ({ tier, id, name, env, icon, desc, colors, types, level, cost, ticks });

export const ZONES: Zone[] = [
  Z(1, 'pradera', 'Pradera Brisa', 'Pradera', '🌾', 'Hierba alta y flores a las puertas de la Liga. Buen sitio para empezar.', ['#bfe6ff', '#7ccf6a'], ['normal', 'planta', 'bicho', 'volador', 'hada'], 5, 40, 5),
  Z(2, 'bosque', 'Bosque Susurro', 'Bosque', '🌳', 'Árboles viejos donde todo zumba y repta.', ['#9ad1b0', '#2f7d4a'], ['bicho', 'planta', 'veneno', 'hada', 'normal'], 8, 80, 6),
  Z(3, 'playa', 'Playa Coral', 'Playa', '🏖️', 'Arena, rocas mojadas y criaturas que vienen con la marea.', ['#a6dcf5', '#e8d28e'], ['agua', 'volador', 'electrico', 'normal', 'tierra'], 12, 140, 7),
  Z(4, 'cueva', 'Cueva Eco', 'Cueva', '🕳️', 'Galerías oscuras con vetas calientes. Se oye más de lo que se ve.', ['#4b4463', '#2a2438'], ['roca', 'veneno', 'siniestro', 'tierra', 'fantasma', 'lucha', 'fuego'], 16, 220, 8),
  Z(5, 'montana', 'Monte Férreo', 'Montaña', '⛰️', 'Cumbres de hierro y praderas de altura, azotadas por el viento y los rayos.', ['#c4d4ea', '#7a6a58'], ['roca', 'tierra', 'lucha', 'acero', 'volador', 'electrico', 'bicho', 'normal', 'hada', 'planta'], 20, 320, 9),
  Z(6, 'volcan', 'Volcán Ascua', 'Volcán', '🌋', 'Ríos de lava. Aquí viven las grandes criaturas de fuego.', ['#f2a36b', '#5a2316'], ['fuego', 'dragon', 'tierra', 'roca'], 24, 450, 10),
  Z(7, 'abismo', 'Fosa Azul', 'Zona acuática', '🌊', 'Aguas profundas y heladas, lejos de cualquier orilla.', ['#3f7fc4', '#0d2547'], ['agua', 'hielo', 'psiquico', 'dragon'], 28, 600, 11),
  Z(8, 'ruinas', 'Ruinas del Ocaso', 'Ruinas', '🏛️', 'Templos caídos, comidos por la selva, donde aún queda algo despierto.', ['#e3a7c4', '#4a3457'], ['fantasma', 'psiquico', 'siniestro', 'acero', 'planta', 'veneno', 'bicho', 'hada', 'normal'], 32, 800, 12),
  Z(9, 'santuario', 'Santuario Estelar', 'Zona especial', '✨', 'Donde habitan los legendarios. Solo para una Liga completa.', ['#1b1f4a', '#6d5bd0'], [], 40, 2000, 20),
];

export const zoneById = (id: string): Zone | undefined => ZONES.find((z) => z.id === id);

/** Excepciones a mano: número de Kuridex → id de zona. */
const OVERRIDES: Record<number, string> = {};

const RARITY_STEP: Record<Rarity, number> = { comun: 0, rara: 1, epica: 3, legendaria: 8 };

/** Lo evolucionado y lo raro sale lejos; dentro de eso manda el tipo. */
function assign(e: CatalogEntry): Zone {
  const fixed = OVERRIDES[e.no] && zoneById(OVERRIDES[e.no]);
  if (fixed) return fixed;
  if (e.rarity === 'legendaria') return ZONES[8];
  const min = Math.min(8, 1 + e.stage * 2 + RARITY_STEP[e.rarity]);
  const target = Math.min(8, min + (e.no % 3) + (e.stage > 0 ? 1 : 0));
  // En la cueva solo quedan las crías de fuego; las evolucionadas viven más lejos.
  const score = (z: Zone, t: CreatureType | undefined) => t !== undefined && z.types.includes(t) && !(t === 'fuego' && z.id === 'cueva' && e.stage > 0);
  const open = ZONES.slice(0, 8).filter((z) => z.tier >= min);
  const match = open.filter((z) => score(z, e.type));
  const pool = match.length ? match : open.filter((z) => score(z, e.type2)).length ? open.filter((z) => score(z, e.type2)) : [ZONES[7]];
  return [...pool].sort((a, b) => Math.abs(a.tier - target) - Math.abs(b.tier - target) || a.tier - b.tier)[0];
}

const ZONE_BY_NO = new Map<number, Zone>(CATALOG.map((e) => [e.no, assign(e)]));
export const zoneOf = (no: number): Zone => ZONE_BY_NO.get(no) as Zone;
export const speciesInZone = (id: string): CatalogEntry[] => CATALOG.filter((e) => zoneOf(e.no).id === id);
