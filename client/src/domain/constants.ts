import type { CreatureType, Rarity, LeaderStatKey } from './types';

export const TICK_MS = 2000;
export const MAX_OFFLINE_TICKS = 1800; // 1 h de progreso offline
export const MAX_GYM_LEVEL = 10;
export const MAX_FORTIFICATION = 5;
export const MAX_LEADER_LEVEL = 50;
export const MAX_LEADER_STAT = 99;
export const TEAM_SIZE = 3;
export const MAX_CHALLENGERS = 5;
export const TRAINING_TICKS = 15;
export const TRAINING_XP = 60;
export const STAGE_COUNT = 13; // 8 gimnasios + 4 Alto Mando + Campeón
export const SAVE_KEY = 'liga-inversa:save:v1';
export const SAVE_VERSION = 1;

/** Sin URL real todavía: la donación es 100% voluntaria y no da ventajas. */
export const DONATION_URL: string | null = null;

export const CREATURE_TYPES: CreatureType[] = [
  'planta',
  'fuego',
  'agua',
  'electrico',
  'roca',
  'sombra',
  'hielo',
  'aire',
];

export const TYPE_META: Record<CreatureType, { label: string; icon: string; color: string }> = {
  planta: { label: 'Flora', icon: '🍃', color: '#4ade80' },
  fuego: { label: 'Ígneo', icon: '🔥', color: '#fb7a3c' },
  agua: { label: 'Marino', icon: '🌊', color: '#38bdf8' },
  electrico: { label: 'Voltaico', icon: '⚡', color: '#facc15' },
  roca: { label: 'Pétreo', icon: '⛰️', color: '#c8a27a' },
  sombra: { label: 'Umbrío', icon: '🌑', color: '#a78bfa' },
  hielo: { label: 'Gélido', icon: '❄️', color: '#7dd3fc' },
  aire: { label: 'Céfiro', icon: '🌪️', color: '#5eead4' },
};

export const RARITY_META: Record<Rarity, { label: string; color: string; stars: number }> = {
  comun: { label: 'Común', color: '#9ca3af', stars: 1 },
  rara: { label: 'Rara', color: '#60a5fa', stars: 2 },
  epica: { label: 'Épica', color: '#c084fc', stars: 3 },
  legendaria: { label: 'Legendaria', color: '#fbbf24', stars: 4 },
};

export const LEADER_STAT_META: Record<LeaderStatKey, { label: string; icon: string; hint: string }> = {
  estrategia: { label: 'Estrategia', icon: '🧠', hint: 'Coordinación del equipo defensivo' },
  resistencia: { label: 'Resistencia', icon: '🛡️', hint: 'Aguante ante asaltos prolongados' },
  carisma: { label: 'Carisma', icon: '✨', hint: 'Moral y sinergia con las criaturas' },
};

export const STAGE_NAMES = [
  'Gimnasio 1',
  'Gimnasio 2',
  'Gimnasio 3',
  'Gimnasio 4',
  'Gimnasio 5',
  'Gimnasio 6',
  'Gimnasio 7',
  'Gimnasio 8',
  'Alto Mando I',
  'Alto Mando II',
  'Alto Mando III',
  'Alto Mando IV',
  'Campeón',
];
