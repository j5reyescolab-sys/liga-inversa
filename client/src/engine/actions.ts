// Mutadores de reglas de negocio. Operan sobre una COPIA del estado (ver reducer).
// Devuelven false si la acción no es válida; el reducer descarta entonces la copia.
import { MAX_LEADER_LEVEL, TEAM_SIZE, TRAINING_TICKS, TRAINING_XP } from '../domain/constants';
import {
  TRAIN_CREATURE_COST,
  canAfford,
  creatureXpToNext,
  fortAtMax,
  gymAtMax,
  gymFortifyCost,
  gymUpgradeCost,
  leaderAtMax,
  leaderStatCost,
  leaderUpgradeCost,
  leaderXpToNext,
  statAtMax,
} from '../domain/formulas';
import type { Cost, Creature, GameState, Leader, LeaderStatKey } from '../domain/types';
import { pushLog } from './log';

const pay = (s: GameState, cost: Cost) => {
  s.resources.oro -= cost.oro ?? 0;
  s.resources.esencia -= cost.esencia ?? 0;
};

export function assignCreature(s: GameState, creatureId: string, leaderId: string): boolean {
  const cr = s.creatures.find((c) => c.id === creatureId);
  const ld = s.leaders.find((l) => l.id === leaderId);
  if (!cr || !ld || cr.status !== 'available' || ld.creatureIds.length >= TEAM_SIZE) return false;
  ld.creatureIds.push(cr.id);
  cr.status = 'assigned';
  cr.leaderId = ld.id;
  pushLog(s, 'mejora', `${cr.name} se une al equipo defensivo de ${ld.name}.`);
  return true;
}

export function unassignCreature(s: GameState, creatureId: string): boolean {
  const cr = s.creatures.find((c) => c.id === creatureId);
  if (!cr || cr.status !== 'assigned' || !cr.leaderId) return false;
  const ld = s.leaders.find((l) => l.id === cr.leaderId);
  if (ld) ld.creatureIds = ld.creatureIds.filter((id) => id !== cr.id);
  cr.status = 'available';
  cr.leaderId = null;
  pushLog(s, 'mejora', `${cr.name} vuelve a estar disponible.`);
  return true;
}

export function upgradeGym(s: GameState, gymId: string): boolean {
  const g = s.gyms.find((x) => x.id === gymId);
  if (!g || gymAtMax(g)) return false;
  const cost = gymUpgradeCost(g);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  g.level += 1;
  pushLog(s, 'mejora', `${g.name} sube al nivel ${g.level}.`);
  return true;
}

export function fortifyGym(s: GameState, gymId: string): boolean {
  const g = s.gyms.find((x) => x.id === gymId);
  if (!g || fortAtMax(g)) return false;
  const cost = gymFortifyCost(g);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  g.fortification += 1;
  pushLog(s, 'mejora', `${g.name} refuerza sus defensas (fortificación ${g.fortification}).`);
  return true;
}

/** Suma XP al líder y sube de nivel automáticamente al llenar la barra. */
export function addLeaderXp(l: Leader, amount: number): boolean {
  let leveled = false;
  l.xp += amount;
  while (l.level < MAX_LEADER_LEVEL && l.xp >= leaderXpToNext(l.level)) {
    l.xp -= leaderXpToNext(l.level);
    l.level += 1;
    leveled = true;
  }
  if (l.level >= MAX_LEADER_LEVEL) l.xp = 0;
  return leveled;
}

export function addCreatureXp(cr: Creature, amount: number): boolean {
  let leveled = false;
  cr.xp += amount;
  while (cr.xp >= creatureXpToNext(cr.level)) {
    cr.xp -= creatureXpToNext(cr.level);
    cr.level += 1;
    cr.stats.hp += Math.ceil(cr.stats.hp * 0.05);
    cr.stats.atk += Math.ceil(cr.stats.atk * 0.05);
    cr.stats.def += Math.ceil(cr.stats.def * 0.05);
    cr.stats.spd += Math.ceil(cr.stats.spd * 0.05);
    leveled = true;
  }
  return leveled;
}

export function upgradeLeader(s: GameState, leaderId: string): boolean {
  const l = s.leaders.find((x) => x.id === leaderId);
  if (!l || leaderAtMax(l)) return false;
  const cost = leaderUpgradeCost(l);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  l.level += 1;
  pushLog(s, 'mejora', `${l.name} asciende al nivel ${l.level}.`);
  return true;
}

export function trainLeaderStat(s: GameState, leaderId: string, stat: LeaderStatKey): boolean {
  const l = s.leaders.find((x) => x.id === leaderId);
  if (!l || statAtMax(l, stat)) return false;
  const cost = leaderStatCost(l, stat);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  l.stats[stat] += 2;
  pushLog(s, 'mejora', `${l.name} mejora ${stat} (${l.stats[stat]}).`);
  return true;
}

export function trainCreature(s: GameState, creatureId: string): boolean {
  const cr = s.creatures.find((c) => c.id === creatureId);
  if (!cr || cr.status !== 'available' || !canAfford(s.resources, TRAIN_CREATURE_COST)) return false;
  pay(s, TRAIN_CREATURE_COST);
  cr.status = 'training';
  cr.trainingTicksLeft = TRAINING_TICKS;
  pushLog(s, 'mejora', `${cr.name} comienza su entrenamiento.`);
  return true;
}

/** Avanza el entrenamiento de las criaturas (1 tick). */
export function tickTraining(s: GameState): void {
  for (const cr of s.creatures) {
    if (cr.status !== 'training') continue;
    cr.trainingTicksLeft -= 1;
    if (cr.trainingTicksLeft <= 0) {
      cr.status = 'available';
      cr.trainingTicksLeft = 0;
      const up = addCreatureXp(cr, TRAINING_XP);
      pushLog(s, 'mejora', `${cr.name} termina de entrenar${up ? ` y sube al nivel ${cr.level}` : ''}.`);
    }
  }
}
