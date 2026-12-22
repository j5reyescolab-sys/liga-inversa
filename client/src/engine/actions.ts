import { MAX_CREATURE_LEVEL, applyEvolution, evolutionsOf, levelUpCost } from '../domain/growth';
import { fortRequiredLevel } from '../domain/forts';
import { gymIdOpen, gymOpen } from '../domain/gyms';
// Mutadores de reglas de negocio. Operan sobre una COPIA del estado (ver reducer).
// Devuelven false si la acción no es válida; el reducer descarta entonces la copia.
import { ASPIRANT_SLOT_COSTS, clearsForSlot, gymKey, unlockGems, GLOBAL_PERKS, GYM_PERKS, MAX_MOVES, MAX_TEAM_SIZE, SPEED_COSTS, TRAINING_TICKS, TRAINING_XP } from '../domain/constants';
import { CATALOG, newCreatureFrom } from '../data/catalog';
import type { GlobalPerk, GymPerk } from '../domain/constants';
import { copyPrice } from '../domain/dex';
import { isUnlocked } from '../domain/formulas';
import {
  TRAIN_CREATURE_COST,
  canAfford,
  creatureXpToNext,
  fortAtMax,
  gymAtMax,
  gymFortifyCost,
  gymTypeChangeCost,
  gymUpgradeCost,
  learnMoveCost,
  teamExpandCost,
  teamSizeOf,
  leaderAtMax,
  leaderMaxLevel,
  eliteMaxLevel,
  leaderStatCost,
  leaderUpgradeCost,
  leaderXpToNext,
  statAtMax,
} from '../domain/formulas';
import { eliteTypeChangeCost, eliteUpgradeCost, canTrainStat, MAX_CREATURE_STAT, STAT_TRAIN_GAIN, statTrainCost } from '../domain/formulas';
import type { AvatarConfig } from '../domain/avatar';
import type { Cost, Creature, CreatureType, GameState, Leader, LeaderStatKey, Stats } from '../domain/types';
import { pushLog } from './log';

const locked = (s: GameState, key: string) => !isUnlocked(s, key);
/** ¿Está cerrada esta posibilidad en el gimnasio del líder? */
const lockedFor = (s: GameState, leaderId: string | null, perk: GymPerk) => {
  const l = s.leaders.find((x) => x.id === leaderId);
  return !l || locked(s, gymKey(l.gymId, perk));
};

const pay = (s: GameState, cost: Cost) => {
  s.resources.oro -= cost.oro ?? 0;
  s.resources.gemas -= cost.gemas ?? 0;
};

export function assignCreature(s: GameState, creatureId: string, leaderId: string): boolean {
  const cr = s.creatures.find((c) => c.id === creatureId);
  const ld = s.leaders.find((l) => l.id === leaderId);
  if (!cr || !ld || !gymIdOpen(s, ld.gymId) || cr.status !== 'available' || ld.creatureIds.length >= teamSizeOf(s, ld)) return false;
  ld.creatureIds.push(cr.id);
  cr.status = 'assigned';
  cr.leaderId = ld.id;
  pushLog(s, 'mejora', `${cr.name} se une al equipo defensivo de ${ld.name}.`);
  return true;
}

export function unassignCreature(s: GameState, creatureId: string): boolean {
  const cr = s.creatures.find((c) => c.id === creatureId);
  if (!cr || cr.status !== 'assigned' || !cr.leaderId || lockedFor(s, cr.leaderId, 'kurimons')) return false;
  const ld = s.leaders.find((l) => l.id === cr.leaderId);
  if (ld) ld.creatureIds = ld.creatureIds.filter((id) => id !== cr.id);
  cr.status = 'available';
  cr.leaderId = null;
  pushLog(s, 'mejora', `${cr.name} vuelve a estar disponible.`);
  return true;
}

export function upgradeGym(s: GameState, gymId: string): boolean {
  if (locked(s, gymKey(gymId, 'nivel'))) return false;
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
  if (locked(s, gymKey(gymId, 'nivel'))) return false;
  const g = s.gyms.find((x) => x.id === gymId);
  if (!g || fortAtMax(g) || g.level < fortRequiredLevel(g, g.fortification + 1)) return false;
  const cost = gymFortifyCost(g);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  g.fortification += 1;
  pushLog(s, 'mejora', `${g.name} levanta la fortificación ${g.fortification}: un combate más antes del líder.`);
  return true;
}

/** Suma XP al líder y sube de nivel automáticamente al llenar la barra. */
export function addLeaderXp(l: Leader, amount: number): boolean {
  let leveled = false;
  l.xp += amount;
  while (l.level < leaderMaxLevel(l) && l.xp >= leaderXpToNext(l.level)) {
    l.xp -= leaderXpToNext(l.level);
    l.level += 1;
    leveled = true;
  }
  if (l.level >= leaderMaxLevel(l)) l.xp = 0;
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
    cr.stats.sat += Math.ceil(cr.stats.sat * 0.05);
    cr.stats.sdf += Math.ceil(cr.stats.sdf * 0.05);
    leveled = true;
  }
  return leveled;
}

export function upgradeLeader(s: GameState, leaderId: string): boolean {
  if (lockedFor(s, leaderId, 'nivel')) return false;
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
  if (lockedFor(s, leaderId, 'nivel')) return false;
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

/** Estrategia: reconvertir un gimnasio a otro tipo (el líder se especializa en él). */
export function changeGymType(s: GameState, gymId: string, newType: CreatureType): boolean {
  if (locked(s, gymKey(gymId, 'tipo'))) return false;
  const g = s.gyms.find((x) => x.id === gymId);
  if (!g || g.type === newType) return false;
  const cost = gymTypeChangeCost(g);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  const old = g.type;
  g.type = newType;
  const ld = s.leaders.find((l) => l.id === g.leaderId);
  if (ld) ld.specialty = newType;
  pushLog(s, 'mejora', `${g.name} cambia de tipo ${old} a ${newType}. Los aspirantes tendrán que readaptarse.`);
  return true;
}

/** Estrategia: un hueco más en el equipo defensivo ("una criatura extra"). */
export function expandGymTeam(s: GameState, gymId: string): boolean {
  const g = s.gyms.find((x) => x.id === gymId);
  if (!g || !gymOpen(s, g.number) || g.teamSize >= MAX_TEAM_SIZE) return false;
  const cost = teamExpandCost(g);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  g.teamSize += 1;
  pushLog(s, 'mejora', `${g.name} amplía su equipo defensivo a ${g.teamSize} Kurimons.`);
  return true;
}

/** Estrategia: enseñar un ataque de otro tipo (cubre debilidades y sorprende al aspirante). */
export function learnMove(s: GameState, creatureId: string, moveType: CreatureType): boolean {
  const c = s.creatures.find((x) => x.id === creatureId);
  if (!c || c.moves.includes(moveType) || c.moves.length >= MAX_MOVES) return false;
  if (c.status === 'assigned' && lockedFor(s, c.leaderId, 'ataques')) return false;
  const cost = learnMoveCost(c);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  c.moves.push(moveType);
  pushLog(s, 'mejora', `${c.name} aprende un ataque de tipo ${moveType}.`);
  return true;
}

export function forgetMove(s: GameState, creatureId: string, moveType: CreatureType): boolean {
  const c = s.creatures.find((x) => x.id === creatureId);
  if (!c || c.moves[0] === moveType || !c.moves.includes(moveType)) return false;
  if (c.status === 'assigned' && lockedFor(s, c.leaderId, 'ataques')) return false;
  c.moves = c.moves.filter((m) => m !== moveType);
  return true;
}

/** Perfil del jugador: nombre, Liga y aspecto. Termina la intro. */
export function setProfile(s: GameState, name: string, leagueName: string, avatar: AvatarConfig): boolean {
  const n = name.trim().slice(0, 24) || 'Campeón';
  const l = leagueName.trim().slice(0, 28) || s.leagueName;
  const first = !s.introDone;
  s.player = { name: n, avatar };
  s.leagueName = l;
  s.champion.name = n;
  s.introDone = true;
  if (first) pushLog(s, 'sistema', `${n} toma el mando de la ${l}. Que nadie vuelva a ganar fácil.`);
  return true;
}

/** Mapa: un guardián vigila un tramo del camino (1-12 = camino hacia la etapa N). */
export function placeGuard(s: GameState, creatureId: string, segment: number): boolean {
  if (locked(s, 'camino')) return false;
  const c = s.creatures.find((x) => x.id === creatureId);
  if (!c || c.status !== 'available' || segment < 1 || segment > 12) return false;
  if (s.creatures.some((x) => x.status === 'guarding' && x.guardSegment === segment)) return false;
  c.status = 'guarding';
  c.guardSegment = segment;
  pushLog(s, 'mejora', `${c.name} vigila el camino (tramo ${segment}).`);
  return true;
}

export function removeGuard(s: GameState, creatureId: string): boolean {
  if (locked(s, 'camino')) return false;
  const c = s.creatures.find((x) => x.id === creatureId);
  if (!c || c.status !== 'guarding') return false;
  c.status = 'available';
  c.guardSegment = null;
  return true;
}

/** Cambia una criatura del equipo de un líder por otra libre (mismo hueco). */
export function swapCreature(s: GameState, outId: string, inId: string): boolean {
  const out = s.creatures.find((c) => c.id === outId);
  const inn = s.creatures.find((c) => c.id === inId);
  if (!out || !inn || out.status !== 'assigned' || inn.status !== 'available' || !out.leaderId || lockedFor(s, out.leaderId, 'kurimons')) return false;
  const ld = s.leaders.find((l) => l.id === out.leaderId);
  if (!ld) return false;
  ld.creatureIds = ld.creatureIds.map((id) => (id === out.id ? inn.id : id));
  inn.status = 'assigned';
  inn.leaderId = ld.id;
  out.status = 'available';
  out.leaderId = null;
  pushLog(s, 'mejora', `${inn.name} releva a ${out.name} en el equipo de ${ld.name}.`);
  return true;
}

/** Entrena una estadística concreta de una criatura pagando esencia. */
export function trainStat(s: GameState, creatureId: string, stat: keyof Stats): boolean {
  const c = s.creatures.find((x) => x.id === creatureId);
  if (!c || !canTrainStat(c, stat)) return false;
  const cost = statTrainCost(c, stat);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  c.stats[stat] = Math.min(MAX_CREATURE_STAT, c.stats[stat] + STAT_TRAIN_GAIN[stat]);
  c.training = { ...c.training, [stat]: (c.training?.[stat] ?? 0) + 1 };
  return true;
}

/** Cambia el guardián de un tramo por otra criatura libre (mismo puesto). */
export function swapGuard(s: GameState, outId: string, inId: string): boolean {
  if (locked(s, 'camino')) return false;
  const out = s.creatures.find((c) => c.id === outId);
  const inn = s.creatures.find((c) => c.id === inId);
  if (!out || !inn || out.status !== 'guarding' || inn.status !== 'available' || out.guardSegment === null) return false;
  inn.status = 'guarding';
  inn.guardSegment = out.guardSegment;
  out.status = 'available';
  out.guardSegment = null;
  pushLog(s, 'mejora', `${inn.name} releva a ${out.name} en el mini combate del tramo ${inn.guardSegment}.`);
  return true;
}

/** Compra un bicho del catálogo con gemas: aparece libre en tu colección. */
export function buyCreature(s: GameState, catalogId: string): boolean {
  const entry = CATALOG.find((e) => e.id === catalogId);
  // Solo se consiguen más unidades de lo ya capturado.
  if (!entry || !s.dex.captured.includes(entry.no)) return false;
  const cost: Cost = { oro: copyPrice(s, entry) };
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  s.purchaseCounter += 1;
  s.creatures.push(newCreatureFrom(entry, `cr-b${s.purchaseCounter}`));
  pushLog(s, 'mejora', `Consigues otra unidad de ${entry.name}.`);
  return true;
}

/** Sube un nivel a un miembro del Alto Mando o al Campeón (id "champion"). */
export function upgradeElite(s: GameState, id: string): boolean {
  if (locked(s, 'altomando')) return false;
  const target = id === 'champion' ? s.champion : s.elite.find((e) => e.id === id);
  if (!target || target.level >= eliteMaxLevel(id)) return false;
  const cost = eliteUpgradeCost(target.level);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  target.level += 1;
  pushLog(s, 'mejora', `${target.name} sube al nivel ${target.level}.`);
  return true;
}

/** Cambia el tipo principal de un miembro del Alto Mando. */
export function changeEliteType(s: GameState, id: string, newType: CreatureType): boolean {
  if (locked(s, 'altomando')) return false;
  const e = s.elite.find((x) => x.id === id);
  if (!e || e.type === newType) return false;
  const cost = eliteTypeChangeCost(e.level);
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  e.type = newType;
  if (e.team[0]) e.team[0].type = newType;
  pushLog(s, 'mejora', `${e.name} pasa a especializarse en ${newType}. Los aspirantes tendrán que readaptarse.`);
  return true;
}

/** Compra un bicho y lo coloca directamente en un hueco libre del equipo de un líder. */
export function buyAndAssign(s: GameState, catalogId: string, leaderId: string): boolean {
  const ld = s.leaders.find((l) => l.id === leaderId);
  if (!ld || !gymIdOpen(s, ld.gymId) || ld.creatureIds.length >= teamSizeOf(s, ld)) return false;
  if (!buyCreature(s, catalogId)) return false;
  const bought = s.creatures[s.creatures.length - 1];
  ld.creatureIds.push(bought.id);
  bought.status = 'assigned';
  bought.leaderId = ld.id;
  return true;
}

/** Desbloquea para siempre una velocidad de simulación más rápida. */
export function unlockSpeed(s: GameState, speed: 3 | 8): boolean {
  if (s.speedLevel >= speed || (speed === 8 && s.speedLevel < 3)) return false;
  const cost: Cost = { oro: SPEED_COSTS[speed] };
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  s.speedLevel = speed;
  pushLog(s, 'mejora', `Desbloqueas la velocidad x${speed}.`);
  return true;
}

/** Compra el siguiente nivel de "Más aspirantes". */
export function buyAspirantSlot(s: GameState): boolean {
  const next = s.aspirantSlots + 1;
  if (!ASPIRANT_SLOT_COSTS[next] || s.totals.leagueBreaches < clearsForSlot(next)) return false;
  const cost: Cost = { oro: ASPIRANT_SLOT_COSTS[next] };
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  s.aspirantSlots = next;
  pushLog(s, 'mejora', `Ahora pueden intentar la Liga ${next} aspirantes a la vez.`);
  return true;
}

/** Gasta gemas para abrir una posibilidad nueva, para siempre. */
export function unlock(s: GameState, key: string): boolean {
  const gems = unlockGems(key);
  const [id] = key.split(':');
  if (id.startsWith('gym-') && !gymIdOpen(s, id)) return false;
  if (!gems || isUnlocked(s, key) || !canAfford(s.resources, { gemas: gems })) return false;
  pay(s, { gemas: gems });
  s.unlocks.push(key);
  const [gymId, perk] = key.split(':');
  const gym = s.gyms.find((g) => g.id === gymId);
  const what = gym ? `${GYM_PERKS[perk as GymPerk].label.toLowerCase()} en ${gym.name}` : GLOBAL_PERKS[key as GlobalPerk].label.toLowerCase();
  pushLog(s, 'mejora', `Abres: ${what}.`);
  return true;
}

/** Paga oro por un nivel más. Vale esté donde esté el Kurimon. */
export function levelUp(s: GameState, creatureId: string): boolean {
  const c = s.creatures.find((x) => x.id === creatureId);
  if (!c || c.level >= MAX_CREATURE_LEVEL) return false;
  const cost: Cost = { oro: levelUpCost(c.level) };
  if (!canAfford(s.resources, cost)) return false;
  pay(s, cost);
  addCreatureXp(c, creatureXpToNext(c.level) - c.xp);
  pushLog(s, 'mejora', `${c.name} sube al nivel ${c.level}.`);
  return true;
}

export function evolve(s: GameState, creatureId: string, speciesId: string): boolean {
  const c = s.creatures.find((x) => x.id === creatureId);
  const next = c && evolutionsOf(c).find((x) => x.to.id === speciesId);
  if (!c || !next || c.level < next.level || c.status === 'training' || !canAfford(s.resources, { oro: next.cost })) return false;
  pay(s, { oro: next.cost });
  const before = c.name;
  applyEvolution(c, next.to);
  if (!s.dex.discovered.includes(next.to.no)) s.dex.discovered.push(next.to.no);
  if (!s.dex.captured.includes(next.to.no)) s.dex.captured.push(next.to.no);
  pushLog(s, 'mejora', `¡${before} evoluciona a ${c.name}!`);
  return true;
}
