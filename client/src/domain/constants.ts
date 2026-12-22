import type { CreatureType, Rarity, LeaderStatKey } from './types';

export const TICK_MS = 2000;
export const MAX_OFFLINE_TICKS = 1800; // 1 h de progreso offline
/** Nivel máximo de un gimnasio: 20 el primero, 55 el octavo (de 5 en 5). */
export const gymMaxLevel = (number: number): number => 15 + 5 * number;
export const MAX_FORTIFICATION = 5;
export const MAX_LEADER_LEVEL = 50;
export const MAX_LEADER_STAT = 99;
export const TEAM_SIZE = 3; // huecos base de un gimnasio
export const MAX_TEAM_SIZE = 6;
export const MAX_MOVES = 3; // 1 innato + 2 enseñados
export const ADAPT_TICKS = 15; // lo que tarda un aspirante en rehacer su equipo
export const MAX_CHALLENGERS = 5;
export const GUARD_POWER_MULT = 4; // un guardián del camino pelea solo contra todo el equipo
export const CROSS_TICKS = 4;
export const TRAINING_TICKS = 15;
export const TRAINING_XP = 60;
export const STAGE_COUNT = 13; // 8 gimnasios + 4 Alto Mando + Campeón
export const SAVE_KEY = 'liga-inversa:save:v12';
export const SAVE_VERSION = 12;

/** Sin URL real todavía: la donación es 100% voluntaria y no da ventajas. */
export const DONATION_URL: string | null = null;

export const CREATURE_TYPES: CreatureType[] = [
  'normal', 'fuego', 'agua', 'planta', 'electrico', 'hielo', 'lucha', 'veneno', 'tierra',
  'volador', 'psiquico', 'bicho', 'roca', 'fantasma', 'dragon', 'siniestro', 'acero', 'hada',
];

export const TYPE_META: Record<CreatureType, { label: string; icon: string; color: string }> = {
  normal: { label: 'Normal', icon: '⚪', color: '#b8b8a8' },
  fuego: { label: 'Fuego', icon: '🔥', color: '#fb7a3c' },
  agua: { label: 'Agua', icon: '💧', color: '#38bdf8' },
  planta: { label: 'Planta', icon: '🍃', color: '#4ade80' },
  electrico: { label: 'Eléctrico', icon: '⚡', color: '#facc15' },
  hielo: { label: 'Hielo', icon: '❄️', color: '#7dd3fc' },
  lucha: { label: 'Lucha', icon: '🥊', color: '#e0553d' },
  veneno: { label: 'Veneno', icon: '☠️', color: '#c264d8' },
  tierra: { label: 'Tierra', icon: '🌋', color: '#d9a85b' },
  volador: { label: 'Volador', icon: '🪽', color: '#a3b4f5' },
  psiquico: { label: 'Psíquico', icon: '🔮', color: '#f472b6' },
  bicho: { label: 'Bicho', icon: '🐛', color: '#a3c93a' },
  roca: { label: 'Roca', icon: '⛰️', color: '#b8a06a' },
  fantasma: { label: 'Fantasma', icon: '👻', color: '#8b7bd8' },
  dragon: { label: 'Dragón', icon: '🐉', color: '#6f5bf0' },
  siniestro: { label: 'Siniestro', icon: '🌑', color: '#8a6f63' },
  acero: { label: 'Acero', icon: '⚙️', color: '#9fb4c4' },
  hada: { label: 'Hada', icon: '✨', color: '#f9a8d4' },
};

export const RARITY_META: Record<Rarity, { label: string; color: string; stars: number }> = {
  comun: { label: 'Común', color: '#9ca3af', stars: 1 },
  rara: { label: 'Poco común', color: '#60a5fa', stars: 2 },
  epica: { label: 'Raro', color: '#c084fc', stars: 3 },
  legendaria: { label: 'Legendario', color: '#fbbf24', stars: 4 },
};

export const LEADER_STAT_META: Record<LeaderStatKey, { label: string; icon: string; hint: string }> = {
  estrategia: { label: 'Estrategia', icon: '🧠', hint: 'Elegir bien qué Kurimon sale cuando cae otro' },
  resistencia: { label: 'Resistencia', icon: '🛡️', hint: 'Aguantar los golpes súper eficaces' },
  carisma: { label: 'Carisma', icon: '✨', hint: 'Ataques más fuertes de los Kurimons de su tipo' },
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

/** Cada cuántos ciclos llega un aspirante nuevo cuando faltan en la Liga. */
export const ARRIVAL_DELAY = 45;

/**
 * Mejora "Más aspirantes": cuántos pueden intentar la Liga a la vez (empiezas con 1).
 * Cada vez que te superan se desbloquea el siguiente nivel, que se compra con gemas.
 */
export const ASPIRANT_SLOT_COSTS: Record<number, number> = { 2: 400, 3: 1000, 4: 2000, 5: 3500 };
export const clearsForSlot = (slot: number): number => slot - 1;

/** Velocidades de simulación que se compran con gemas (la x1 y la pausa son gratis). */
export const SPEED_COSTS: Record<3 | 8, number> = { 3: 250, 8: 900 };

/** Recompensas en gemas. */
export const clearReward = (minutes: number, difficulty: number): number =>
  Math.round((300 + 60 * minutes) * (0.6 + 0.2 * difficulty));
export const giveUpReward = (stage: number, difficulty: number): number =>
  Math.round((15 + 10 * stage) * (0.6 + 0.2 * difficulty));

export type Feature =
  | 'buyCreatures'
  | 'teamEdit'
  | 'gymLevel'
  | 'creatureTrain'
  | 'leaderLevel'
  | 'fortify'
  | 'leaderStats'
  | 'moves'
  | 'creatureStats'
  | 'guardians'
  | 'teamExpand'
  | 'gymType';

/** Veces que la Liga debe ser superada para desbloquear cada mejora. */
export const FEATURE_UNLOCKS: Record<Feature, { clears: number; label: string }> = {
  buyCreatures: { clears: 1, label: 'Comprar Kurimons en la tienda' },
  teamEdit: { clears: 1, label: 'Cambiar los equipos defensivos' },
  gymLevel: { clears: 1, label: 'Subir el nivel de los gimnasios' },
  creatureTrain: { clears: 2, label: 'Entrenar Kurimons' },
  leaderLevel: { clears: 2, label: 'Subir el nivel de los líderes' },
  fortify: { clears: 2, label: 'Fortificar gimnasios' },
  leaderStats: { clears: 3, label: 'Mejorar atributos de los líderes' },
  moves: { clears: 3, label: 'Enseñar y olvidar ataques' },
  creatureStats: { clears: 4, label: 'Entrenar estadísticas de Kurimons' },
  guardians: { clears: 2, label: 'Cambiar los guardianes de los mini combates' },
  teamExpand: { clears: 5, label: 'Ampliar el equipo con más huecos' },
  gymType: { clears: 6, label: 'Cambiar el tipo de un gimnasio' },
};

// ---- Escala de niveles ----------------------------------------------------------
/** Nivel máximo de cada etapa: gimnasios 20-55, Alto Mando 60-75, Campeón 80. */
export const STAGE_LEVELS = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80];
export const stageLevel = (stage: number): number => STAGE_LEVELS[Math.max(0, Math.min(12, stage))];
/** Techo al que se puede subir cada miembro del Alto Mando (+5) y el Campeón. */
export const ELITE_MAX_LEVELS = [65, 70, 75, 80];
export const CHAMPION_MAX_LEVEL = 90;
export const MAX_CHALLENGER_LEVEL = 100;
/** Poder base por nivel: la misma curva para todos. */
export const POWER_PER_LEVEL = 55;
export const levelPower = (level: number): number => POWER_PER_LEVEL * level;
