import {
  MAX_FORTIFICATION,
  MAX_LEADER_LEVEL,
  gymMaxLevel,
  MAX_LEADER_STAT,
  GUARD_POWER_MULT,
  TEAM_SIZE,
  TICK_MS,
} from './constants';
import { FEATURE_UNLOCKS } from './constants';
import type { Feature } from './constants';
import { matchupFactor } from './typechart';
import type { Defender } from './typechart';
import type {
  Challenger,
  Cost,
  Creature,
  GameState,
  Gym,
  Leader,
  LeaderStatKey,
  Resources,
} from './types';

// ---- Poder -------------------------------------------------------------

export const creaturePower = (c: Creature): number =>
  Math.round((c.stats.hp / 3 + c.stats.atk + c.stats.def + c.stats.spd / 2) * (1 + c.level * 0.08));

export const leaderBasePower = (l: Leader): number =>
  Math.round(l.level * 6 + (l.stats.estrategia + l.stats.resistencia + l.stats.carisma) * 0.75);

// ---- Atributos del líder: cada uno hace algo distinto ---------------------------
/** Carisma: bono de las criaturas de su tipo (30 puntos = +20%). */
export const specialtyBonus = (l: Leader): number => 0.08 + l.stats.carisma * 0.004;
/** Estrategia: cuánto pesa a su favor el emparejamiento de tipos (0-1). */
export const typeWeight = (l: Leader | null): number => (l ? 0.4 + l.stats.estrategia * 0.005 : 0.5);
/** Resistencia: lo bajo que puede caer la defensa cuando los tipos van en su contra. */
export const disadvantageFloor = (l: Leader | null): number => (l ? Math.min(1, 0.6 + l.stats.resistencia * 0.004) : 0.65);

export const leaderCreatures = (s: GameState, l: Leader): Creature[] =>
  l.creatureIds
    .map((id) => s.creatures.find((c) => c.id === id))
    .filter((c): c is Creature => !!c);

/** Poder defensivo del líder: él mismo + su equipo (con el bono de carisma si coincide la especialidad). */
export const leaderDefense = (s: GameState, l: Leader): number =>
  Math.round(
    leaderBasePower(l) +
      leaderCreatures(s, l).reduce(
        (sum, c) => sum + creaturePower(c) * (c.type === l.specialty ? 1 + specialtyBonus(l) : 1),
        0,
      ),
  );

export const gymMultiplier = (g: Gym): number =>
  1 + (g.level - 1) * 0.037 + g.fortification * 0.12;

export const gymDefense = (s: GameState, g: Gym): number => {
  const leader = s.leaders.find((l) => l.id === g.leaderId);
  return leader ? Math.round(leaderDefense(s, leader) * gymMultiplier(g)) : 0;
};

export const elitePower = (level: number): number => level * 50;

/** El Alto Mando y el Campeón crecen con la Liga (aún no son mejorables por el jugador). */
export const eliteLevelFor = (s: GameState, base: number): number => base + (leagueLevel(s) - 6);

export const challengerPower = (c: Challenger): number =>
  c.team.reduce((sum, m) => sum + m.power, 0);

/** Defensa que enfrenta un aspirante en su etapa actual (0-7 gym, 8-11 Alto Mando, 12 Campeón). */
export const defenseAtStage = (s: GameState, stage: number): number => {
  if (stage < 8) {
    const gym = s.gyms.find((g) => g.number === stage + 1);
    return gym ? gymDefense(s, gym) : 0;
  }
  if (stage < 12) return elitePower(eliteLevelFor(s, s.elite[stage - 8]?.level ?? 40));
  return elitePower(eliteLevelFor(s, s.champion.level));
};

// ---- Tipos y estrategia ------------------------------------------------------

/** Huecos del equipo defensivo de un líder (los define su gimnasio). */
export const teamSizeOf = (s: GameState, l: Leader): number =>
  s.gyms.find((g) => g.id === l.gymId)?.teamSize ?? TEAM_SIZE;

/** Quién defiende en una etapa: tipo del gimnasio/miembro + criaturas con sus ataques. */
export function defendersAtStage(s: GameState, stage: number): Defender[] {
  if (stage < 8) {
    const gym = s.gyms.find((g) => g.number === stage + 1);
    if (!gym) return [];
    const leader = s.leaders.find((l) => l.id === gym.leaderId);
    const out: Defender[] = [{ type: gym.type, moves: [gym.type] }];
    if (leader) for (const c of leaderCreatures(s, leader)) out.push({ type: c.type, moves: c.moves });
    return out;
  }
  const own = stage < 12 ? s.elite[stage - 8] : undefined;
  const members = own ? [{ type: own.type }, ...own.team] : s.champion.team;
  return members.map((m) => ({ type: m.type, moves: [m.type] }));
}

export const defenseSignature = (defs: Defender[]): string =>
  defs.map((d) => `${d.type}:${[...d.moves].sort().join('+')}`).sort().join('|');

/** Multiplicador (>1 = a favor de la Liga) que aplica el emparejamiento de tipos. */
/** Guardián del tramo que el aspirante debe cruzar antes de su etapa (si lo hay). */
export const pendingGuard = (s: GameState, ch: Challenger): Creature | null =>
  ch.stage >= 1 && ch.stage <= 12 && ch.crossed !== ch.stage
    ? (s.creatures.find((c) => c.status === 'guarding' && c.guardSegment === ch.stage) ?? null)
    : null;

export const guardPower = (c: Creature): number => creaturePower(c) * GUARD_POWER_MULT;

/** Lo que tiene delante ahora: el guardián del camino o la etapa. */
export function currentDefenders(s: GameState, ch: Challenger): Defender[] {
  const g = pendingGuard(s, ch);
  return g ? [{ type: g.type, moves: g.moves }] : defendersAtStage(s, Math.min(ch.stage, 12));
}

export const obstaclePower = (s: GameState, ch: Challenger): number => {
  const g = pendingGuard(s, ch);
  return g ? guardPower(g) : defenseAtStage(s, Math.min(ch.stage, 12));
};

/** Líder que defiende la etapa actual del aspirante (solo los 8 gimnasios, sin guardián por medio). */
const stageLeader = (s: GameState, ch: Challenger): Leader | null => {
  if (pendingGuard(s, ch) || ch.stage > 7) return null;
  const gym = s.gyms.find((g) => g.number === ch.stage + 1);
  return s.leaders.find((l) => l.id === gym?.leaderId) ?? null;
};

export const typeAdvantage = (s: GameState, ch: Challenger): number => {
  const f = matchupFactor(ch.team.map((m) => m.type), currentDefenders(s, ch));
  const leader = stageLeader(s, ch);
  // Estrategia decide cuánto pesan los tipos; resistencia, lo que duele una desventaja.
  return Math.max(disadvantageFloor(leader), Math.min(1.6, 1 + typeWeight(leader) * (f - 1)));
};

export const winChance = (attack: number, defense: number): number =>
  1 / (1 + Math.exp(-(attack - defense) / Math.max(1, defense * 0.2)));

/** Dificultad defensiva 1-10 aproximada según el poder del gimnasio. */
export const gymDifficulty = (power: number): number =>
  Math.max(1, Math.min(10, Math.round((power - 400) / 200)));

// ---- Economía ------------------------------------------------------------


export const gymUpgradeCost = (g: Gym): Cost => ({ gemas: 2 * g.level * g.level });
export const gymFortifyCost = (g: Gym): Cost => ({ gemas: 150 * (g.fortification + 1) });
export const leaderUpgradeCost = (l: Leader): Cost => ({ gemas: 8 * l.level * l.level });
export const leaderStatCost = (l: Leader, stat: LeaderStatKey): Cost => ({ gemas: 20 + 2 * l.stats[stat] });
export const gymTypeChangeCost = (g: Gym): Cost => ({ gemas: 60 * g.level });
export const teamExpandCost = (g: Gym): Cost => ({ gemas: 250 * (g.teamSize - 2) });
export const MAX_CREATURE_STAT = 160;
export const statTrainCost = (c: Creature, k: keyof Creature['stats']): Cost => ({ gemas: 30 + Math.floor(c.stats[k] / 2) });
export const STAT_TRAIN_GAIN: Record<keyof Creature['stats'], number> = { hp: 4, atk: 2, def: 2, spd: 2 };
export const learnMoveCost = (c: Creature): Cost => ({ gemas: 60 + 40 * (c.moves.length - 1) });
export const eliteUpgradeCost = (level: number): Cost => ({ gemas: 40 * level });
export const eliteTypeChangeCost = (level: number): Cost => ({ gemas: 25 * level });
export const TRAIN_CREATURE_COST: Cost = { gemas: 30 };

export const canAfford = (r: Resources, cost: Cost): boolean => (cost.gemas ?? 0) <= r.gemas;

// ---- Mejoras desbloqueables ---------------------------------------------------

export const clearsOf = (s: GameState): number => s.totals.leagueBreaches;
export const isUnlocked = (s: GameState, f: Feature): boolean => clearsOf(s) >= FEATURE_UNLOCKS[f].clears;
/** Texto del candado, o null si la mejora ya está disponible. */
export const lockText = (s: GameState, f: Feature): string | null => {
  const need = FEATURE_UNLOCKS[f].clears - clearsOf(s);
  return need <= 0 ? null : `Se desbloquea al ser superada la Liga ${FEATURE_UNLOCKS[f].clears === 1 ? 'por primera vez' : `${FEATURE_UNLOCKS[f].clears} veces`}`;
};

export const gymAtMax = (g: Gym) => g.level >= gymMaxLevel(g.number);
export const fortAtMax = (g: Gym) => g.fortification >= MAX_FORTIFICATION;
export const leaderAtMax = (l: Leader) => l.level >= MAX_LEADER_LEVEL;
export const statAtMax = (l: Leader, k: LeaderStatKey) => l.stats[k] >= MAX_LEADER_STAT;

// ---- Experiencia ---------------------------------------------------------

export const creatureXpToNext = (level: number) => 50 + level * 25;
export const leaderXpToNext = (level: number) => 60 + level * 30;

// ---- Derivados de la Liga --------------------------------------------------

export const leagueProgress = (s: GameState): number => {
  const max = s.gyms.reduce((a, g) => a + gymMaxLevel(g.number) + MAX_FORTIFICATION, 0);
  return s.gyms.reduce((a, g) => a + g.level + g.fortification, 0) / max;
};

/** Nivel de Liga 1-15, escalado al progreso total de los gimnasios. */
export const leagueLevel = (s: GameState): number => 1 + Math.floor(14 * leagueProgress(s));

export type GymStatus = 'operativo' | 'asediado' | 'sin-defensa';

export const gymStatus = (s: GameState, g: Gym): GymStatus => {
  const leader = s.leaders.find((l) => l.id === g.leaderId);
  if (!leader || leader.creatureIds.length === 0) return 'sin-defensa';
  const besieged = s.challengers.some((c) => c.stage === g.number - 1 && c.status === 'combatiendo');
  return besieged ? 'asediado' : 'operativo';
};

export const GYM_STATUS_META: Record<GymStatus, { label: string; color: string }> = {
  operativo: { label: 'Operativo', color: '#4ade80' },
  asediado: { label: 'En combate', color: '#fb923c' },
  'sin-defensa': { label: 'Sin defensa', color: '#f87171' },
};

export const formatDuration = (ticks: number): string => {
  const secs = Math.floor((ticks * TICK_MS) / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
};

export { TEAM_SIZE };
