import { fortDefense } from './forts';
import {
  MAX_FORTIFICATION,
  MAX_CHALLENGER_LEVEL,
  gymMaxLevel,
  MAX_LEADER_STAT,
  levelPower,
  stageLevel,
  TEAM_SIZE,
  TICK_MS,
} from './constants';
import { CHAMPION_MAX_LEVEL, ELITE_MAX_LEVELS, teamSlotGems, unlockGems } from './constants';
import { kurimonByName } from '../data/catalog';
import { matchupFactor, typesOf } from './typechart';
import type { Defender } from './typechart';
import type {
  Challenger,
  CreatureType,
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
  Math.round((c.stats.hp / 3 + (c.stats.atk + c.stats.sat) / 2 + (c.stats.def + c.stats.sdf) / 2 + c.stats.spd / 2) * (1 + c.level * 0.08));

export const leaderBasePower = (l: Leader): number =>
  Math.round(l.level * 6 + (l.stats.estrategia + l.stats.resistencia + l.stats.carisma) * 0.75);

// ---- Efectos en el combate (engine/fighters.ts) -------------------------------
/** Estrategia: probabilidad de sacar al mejor relevo cuando cae un Kurimon. */
export const relayChance = (l: Leader): number => Math.min(1, 0.4 + l.stats.estrategia * 0.006);
/** Resistencia: cuánto recorta el daño extra de los golpes súper eficaces. */
export const superEffectiveResist = (l: Leader): number => Math.min(0.5, l.stats.resistencia * 0.004);
/** Nivel del líder: mejora las estadísticas de sus Kurimons en combate. */
export const leaderBoost = (l: Leader): number => l.level / 200;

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
        (sum, c) => sum + creaturePower(c) * (typesOf(c).includes(l.specialty) ? 1 + specialtyBonus(l) : 1),
        0,
      ),
  );

/**
 * Calidad del equipo frente a lo esperable para el nivel del gimnasio: de x0,85 (equipo flojo)
 * a x1,10 (equipo a la altura). El nivel manda; los bichos y el líder afinan.
 */
export const gymQuality = (s: GameState, g: Gym): number => {
  const leader = s.leaders.find((l) => l.id === g.leaderId);
  if (!leader) return 0.85;
  const reference = 80 * g.level + 400;
  return 0.85 + 0.25 * Math.min(1, leaderDefense(s, leader) / reference);
};

export const gymDefense = (s: GameState, g: Gym): number => {
  if (!s.leaders.some((l) => l.id === g.leaderId)) return 0;
  return Math.round(levelPower(g.level) * gymQuality(s, g));
};

/** Alto Mando y Campeón: equipos muy bien armados (x1,05) sobre la misma curva de niveles. */
export const elitePower = (level: number): number => Math.round(levelPower(level) * 1.05);

/** El nivel de un miembro del Alto Mando o del Campeón es el que has comprado (sin efectos ocultos). */
export const eliteLevelFor = (_s: GameState, base: number): number => base;

/** Techo de nivel de cada miembro del Alto Mando (id el-N) y del Campeón. */
export const eliteMaxLevel = (id: string): number =>
  id === 'champion' ? CHAMPION_MAX_LEVEL : ELITE_MAX_LEVELS[Number(id.split('-')[1]) - 1] ?? 80;

/** Nivel de un aspirante frente a una etapa: el de la etapa, ajustado por su dificultad (máx. 100). */
export const aspirantLevel = (stage: number, difficulty: number): number =>
  Math.min(MAX_CHALLENGER_LEVEL, Math.round(stageLevel(stage) * (0.67 + 0.05 * difficulty)));

/** Cada derrota enseña: +1 nivel (hasta +4) sobre lo que marca la etapa. */
export const challengerLevel = (c: Challenger): number =>
  Math.min(MAX_CHALLENGER_LEVEL, aspirantLevel(Math.min(c.stage, 12), c.difficulty) + Math.min(4, c.defeats));

/** Cada derrota enseña algo: +4% de poder por derrota, hasta +20%. */
export const challengerPower = (c: Challenger): number =>
  Math.round(levelPower(challengerLevel(c)) * c.skill * (1 + Math.min(0.2, 0.04 * c.defeats)));

export const leaderMaxLevel = (l: Leader): number => gymMaxLevel(Number(l.gymId.split('-')[1]));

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

/** Tipos de un miembro de equipo del Alto Mando o del Campeón (los de su Kurimon si lo es). */
const memberTypes = (m: { name: string; type: CreatureType }): CreatureType[] => {
  const e = m.name ? kurimonByName(m.name) : undefined;
  return e ? typesOf(e) : [m.type];
};

/** Quién defiende en una etapa: tipo del gimnasio/miembro + criaturas con sus ataques. */
export function defendersAtStage(s: GameState, stage: number, fort?: number): Defender[] {
  if (stage < 8) {
    const gym = s.gyms.find((g) => g.number === stage + 1);
    if (!gym) return [];
    // Con fortificaciones por delante, lo primero que ve es el equipo del refuerzo.
    if (fort !== undefined && fort < gym.fortification) return fortDefense(gym, fort + 1).team.map((e) => ({ types: typesOf(e), moves: typesOf(e) }));
    const leader = s.leaders.find((l) => l.id === gym.leaderId);
    const out: Defender[] = [{ types: [gym.type], moves: [gym.type] }];
    if (leader) for (const c of leaderCreatures(s, leader)) out.push({ types: typesOf(c), moves: [...new Set([...c.moves, ...typesOf(c)])] });
    return out;
  }
  const own = stage < 12 ? s.elite[stage - 8] : undefined;
  const members = own ? [{ type: own.type, name: '' }, ...own.team] : s.champion.team;
  return members.map((m) => {
    const t = memberTypes(m);
    return { types: t, moves: t };
  });
}

export const defenseSignature = (defs: Defender[]): string =>
  defs.map((d) => `${d.types.join('/')}:${[...d.moves].sort().join('+')}`).sort().join('|');

/** Multiplicador (>1 = a favor de la Liga) que aplica el emparejamiento de tipos. */
/** Guardián del tramo que el aspirante debe cruzar antes de su etapa (si lo hay). */
export const pendingGuard = (s: GameState, ch: Challenger): Creature | null =>
  ch.stage >= 1 && ch.stage <= 12 && ch.crossed !== ch.stage
    ? (s.creatures.find((c) => c.status === 'guarding' && c.guardSegment === ch.stage) ?? null)
    : null;

/** Mini combate: algo más de la mitad de la etapa que viene, con la calidad del bicho que lo defiende. */
export const guardPower = (c: Creature): number => {
  const ahead = stageLevel(c.guardSegment ?? 1);
  const q = 0.85 + 0.25 * Math.min(1, creaturePower(c) / (12 * ahead));
  return Math.round(0.55 * levelPower(ahead) * q);
};

/** Lo que tiene delante ahora: el guardián del camino o la etapa. */
export function currentDefenders(s: GameState, ch: Challenger): Defender[] {
  const g = pendingGuard(s, ch);
  return g ? [{ types: typesOf(g), moves: [...new Set([...g.moves, ...typesOf(g)])] }] : defendersAtStage(s, Math.min(ch.stage, 12), ch.fort ?? 0);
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
  const f = matchupFactor(ch.team.map((m) => typesOf(m)), currentDefenders(s, ch));
  const leader = stageLeader(s, ch);
  // Estrategia decide cuánto pesan los tipos; resistencia, lo que duele una desventaja.
  return Math.max(disadvantageFloor(leader), Math.min(1.6, 1 + typeWeight(leader) * (f - 1)));
};

export const winChance = (attack: number, defense: number): number =>
  1 / (1 + Math.exp(-(attack - defense) / Math.max(1, defense * 0.2)));

/** Dificultad defensiva 1-10 aproximada según el poder del gimnasio. */
export const gymDifficulty = (power: number): number =>
  Math.max(1, Math.min(10, Math.round((power - 400) / 350)));

// ---- Economía ------------------------------------------------------------


export const gymUpgradeCost = (g: Gym): Cost => ({ oro: Math.round(0.4 * g.level * g.level) });
export const gymFortifyCost = (g: Gym): Cost => ({ oro: [200, 450, 900][g.fortification] ?? 900 });
export const leaderUpgradeCost = (l: Leader): Cost => ({ oro: Math.round(1.0 * l.level * l.level) });
export const leaderStatCost = (l: Leader, stat: LeaderStatKey): Cost => ({ oro: 20 + 2 * l.stats[stat] });
export const gymTypeChangeCost = (g: Gym): Cost => ({ oro: 60 * g.level });
export const teamExpandCost = (g: Gym): Cost => ({ gemas: teamSlotGems(g.teamSize) });
export const MAX_CREATURE_STAT = 200;
export const statTrainCost = (c: Creature, k: keyof Creature['stats']): Cost => ({ oro: 40 + 30 * (c.training?.[k] ?? 0) + Math.floor(c.stats[k] / 4) });
export const STAT_TRAIN_GAIN: Record<keyof Creature['stats'], number> = { hp: 4, atk: 3, def: 3, spd: 3, sat: 3, sdf: 3 };
/** Potencial: cuanto más rara la especie y más alto el nivel, más veces se puede entrenar cada estadística. */
const POTENTIAL: Record<Creature['rarity'], number> = { comun: 2, rara: 3, epica: 4, legendaria: 5 };
export const trainLimit = (c: Creature): number => POTENTIAL[c.rarity] + Math.floor(c.level / 8);
/** Entre todas las estadísticas: obliga a especializar. */
export const trainTotalLimit = (c: Creature): number => trainLimit(c) * 3;
export const trainedTotal = (c: Creature): number => Object.values(c.training ?? {}).reduce((a, b) => a + (b ?? 0), 0);
export const canTrainStat = (c: Creature, k: keyof Creature['stats']): boolean =>
  (c.training?.[k] ?? 0) < trainLimit(c) && trainedTotal(c) < trainTotalLimit(c) && c.stats[k] < MAX_CREATURE_STAT;
export const learnMoveCost = (c: Creature): Cost => ({ oro: 60 + 40 * (c.moves.length - 1) });
export const eliteUpgradeCost = (level: number): Cost => ({ oro: 40 * level });
export const eliteTypeChangeCost = (level: number): Cost => ({ oro: 25 * level });
export const TRAIN_CREATURE_COST: Cost = { oro: 30 };

export const canAfford = (r: Resources, cost: Cost): boolean => (cost.oro ?? 0) <= r.oro && (cost.gemas ?? 0) <= r.gemas;

// ---- Posibilidades abiertas con gemas ------------------------------------------

export const clearsOf = (s: GameState): number => s.totals.leagueBreaches;
export const isUnlocked = (s: GameState, key: string): boolean => s.unlocks.includes(key);
/** Texto del candado, o null si ya está abierto. */
export const lockText = (s: GameState, key: string): string | null => {
  if (isUnlocked(s, key)) return null;
  const n = unlockGems(key) ?? 1;
  return `Ábrelo con ${n} ${n === 1 ? 'gema' : 'gemas'}`;
};

export const gymAtMax = (g: Gym) => g.level >= gymMaxLevel(g.number);
export const fortAtMax = (g: Gym) => g.fortification >= MAX_FORTIFICATION;
export const leaderAtMax = (l: Leader) => l.level >= leaderMaxLevel(l);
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
