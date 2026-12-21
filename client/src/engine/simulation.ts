// Simulación idle + aspirantes NPC. Preparada para sustituirse por un motor de combate real:
// solo `resolveBattle` decide quién gana un encuentro.
import { ADAPT_TICKS, CROSS_TICKS, MAX_CHALLENGERS, STAGE_COUNT, STAGE_NAMES } from '../domain/constants';
import {
  challengerPower,
  currentDefenders,
  defenseAtStage,
  defenseSignature,
  guardPower,
  pendingGuard,
  typeAdvantage,
  gymIncomePerTick,
  leagueLevel,
  winChance,
} from '../domain/formulas';
import type { Challenger, GameState } from '../domain/types';
import { addCreatureXp, addLeaderXp, tickTraining } from './actions';
import { beastName, createChallenger, pickCounterTypes } from './challengers';
import { pushLog } from './log';

const BATTLE_TICKS = 5;
const RECOVER_TICKS = 8;
/** Paciencia de un aspirante: los más hábiles aguantan más derrotas. */
const maxDefeats = (ch: Challenger) => 3 + Math.floor(ch.difficulty / 3);
/** Cada derrota enseña algo: el equipo sube un poco. */
const learnFromDefeat = (ch: Challenger) =>
  ch.team.forEach((m) => {
    m.level += 1;
    m.power = Math.round(m.power * 1.025);
  });

export type Rng = () => number;

/** Punto de extensión: aquí se enchufará el motor de combate por turnos. */
export function resolveBattle(attack: number, defense: number, rng: Rng): boolean {
  return rng() < winChance(attack, defense);
}

function spawnReplacement(s: GameState, rng: Rng) {
  // Los aspirantes crecen despacio con la Liga: mejorarla tiene que compensar.
  const base = Math.max(1, Math.min(8, 2 + Math.floor((leagueLevel(s) - 6) / 5)));
  const difficulty = Math.max(1, Math.min(10, base + Math.floor(rng() * 4) - 1));
  const ch = createChallenger(s, rng, difficulty);
  s.challengers.push(ch);
  pushLog(s, 'sistema', `${ch.name} (${ch.title}) llega a la Liga.`);
}

function rewardDefense(s: GameState, ch: Challenger) {
  const stage = ch.stage;
  if (stage < 8) {
    const gym = s.gyms.find((g) => g.number === stage + 1)!;
    gym.defensesWon += 1;
    const ld = s.leaders.find((l) => l.id === gym.leaderId);
    s.resources.oro += 15 * gym.level;
    s.resources.esencia += 2;
    if (ld) {
      if (addLeaderXp(ld, 12 + ch.difficulty * 2)) pushLog(s, 'mejora', `${ld.name} sube al nivel ${ld.level} tras defender el gimnasio.`);
      for (const id of ld.creatureIds) {
        const cr = s.creatures.find((c) => c.id === id);
        if (cr) addCreatureXp(cr, 6);
      }
    }
  } else {
    s.resources.oro += 40;
  }
  s.resources.honor += 1;
  s.totals.defensesWon += 1;
}

function stepChallenger(s: GameState, ch: Challenger, rng: Rng): 'ok' | 'removed' {
  ch.ticksActive += 1;
  if (ch.status === 'recuperando') {
    ch.statusTicks -= 1;
    if (ch.statusTicks <= 0) ch.status = 'avanzando';
    return 'ok';
  }
  if (ch.status === 'adaptando') {
    ch.statusTicks -= 1;
    if (ch.statusTicks <= 0) {
      const defs = currentDefenders(s, ch);
      const types = pickCounterTypes(defs, ch.difficulty, rng);
      ch.team.forEach((m, i) => {
        if (types[i]) {
          m.type = types[i];
          m.name = beastName(rng);
        }
      });
      ch.status = 'avanzando';
      pushLog(s, 'sistema', `${ch.name} termina de reorganizar su equipo (${types.join(', ')}) para ${pendingGuard(s, ch) ? 'el camino' : STAGE_NAMES[ch.stage]}.`);
    }
    return 'ok';
  }
  if (ch.status === 'cruzando') {
    ch.statusTicks -= 1;
    if (ch.statusTicks > 0) return 'ok';
    const guard = pendingGuard(s, ch);
    if (!guard) {
      ch.crossed = ch.stage;
      ch.status = 'avanzando';
      return 'ok';
    }
    if (resolveBattle(challengerPower(ch), guardPower(guard) * typeAdvantage(s, ch), rng)) {
      ch.crossed = ch.stage;
      ch.status = 'avanzando';
      addCreatureXp(guard, 8);
      pushLog(s, 'avance', `${ch.name} se abre paso ante ${guard.name} en el camino a ${STAGE_NAMES[ch.stage]}.`);
    } else {
      ch.defeats += 1;
      learnFromDefeat(ch);
      addCreatureXp(guard, 14);
      s.resources.oro += 20;
      s.resources.honor += 1;
      pushLog(s, 'defensa', `${guard.name} frena a ${ch.name} en el camino a ${STAGE_NAMES[ch.stage]}.`);
      if (ch.defeats >= maxDefeats(ch)) {
        s.totals.challengersDefeated += 1;
        pushLog(s, 'defensa', `${ch.name} se rinde tras ${ch.defeats} derrotas.`);
        return 'removed';
      }
      ch.status = 'recuperando';
      ch.statusTicks = RECOVER_TICKS;
    }
    return 'ok';
  }
  if (ch.status === 'avanzando') {
    // Estudia la defensa: si cambió (o es nueva) y le va mal de tipos, tiene que adaptarse.
    const guard = pendingGuard(s, ch);
    const sig = `${guard ? 'seg' : 'etapa'}${ch.stage}#${defenseSignature(currentDefenders(s, ch))}`;
    if (ch.scoutSig !== sig) {
      ch.scoutSig = sig;
      if (typeAdvantage(s, ch) > 1.15) {
        ch.status = 'adaptando';
        ch.statusTicks = ADAPT_TICKS;
        pushLog(s, 'avance', `${ch.name} estudia ${guard ? 'el camino a ' : ''}${STAGE_NAMES[ch.stage]} y se pone a entrenar otro equipo.`);
        return 'ok';
      }
    }
    if (ch.stage >= 1 && ch.crossed !== ch.stage) {
      ch.status = 'cruzando';
      ch.statusTicks = CROSS_TICKS;
      return 'ok';
    }
    ch.crossed = ch.stage;
    ch.status = 'combatiendo';
    ch.statusTicks = BATTLE_TICKS;
    ch.attempts += 1;
    return 'ok';
  }
  // combatiendo
  ch.statusTicks -= 1;
  if (ch.statusTicks > 0) return 'ok';

  const attack = challengerPower(ch);
  const defense = defenseAtStage(s, ch.stage) * typeAdvantage(s, ch);
  const stageName = STAGE_NAMES[ch.stage];
  if (resolveBattle(attack, defense, rng)) {
    const gym = ch.stage < 8 ? s.gyms.find((g) => g.number === ch.stage + 1) : undefined;
    if (gym) gym.breaches += 1;
    ch.stage += 1;
    ch.maxStage = Math.max(ch.maxStage, ch.stage);
    ch.status = 'avanzando';
    ch.team.forEach((m) => {
      m.level += 1;
      m.power = Math.round(m.power * 1.02);
    });
    if (ch.stage >= STAGE_COUNT) {
      s.totals.leagueBreaches += 1;
      s.totals.clearTicksTotal += ch.ticksActive;
      s.totals.fastestClear = s.totals.fastestClear === null ? ch.ticksActive : Math.min(s.totals.fastestClear, ch.ticksActive);
      s.resources.honor = Math.max(0, s.resources.honor - 15);
      pushLog(s, 'liga', `¡${ch.name} ha superado la Liga entera y derrotado al Campeón! Hay que reforzar las defensas.`);
      return 'removed';
    }
    pushLog(s, ch.stage >= 8 ? 'derrota' : 'avance', `${ch.name} supera ${stageName} y avanza hacia ${STAGE_NAMES[ch.stage]}.`);
  } else {
    rewardDefense(s, ch);
    ch.defeats += 1;
    learnFromDefeat(ch);
    pushLog(s, 'defensa', `${stageName} resiste el asalto de ${ch.name}.`);
    if (ch.defeats >= maxDefeats(ch)) {
      s.totals.challengersDefeated += 1;
      pushLog(s, 'defensa', `${ch.name} se rinde tras ${ch.defeats} derrotas.`);
      return 'removed';
    }
    ch.status = 'recuperando';
    ch.statusTicks = RECOVER_TICKS;
  }
  return 'ok';
}

/** Un tick de juego: ingresos pasivos, entrenamiento y aspirantes. Muta `s`. */
export function runTick(s: GameState, rng: Rng): void {
  s.tick += 1;
  for (const g of s.gyms) {
    const inc = gymIncomePerTick(g);
    s.resources.oro += inc.oro;
    s.resources.esencia += inc.esencia;
  }
  tickTraining(s);

  const survivors: Challenger[] = [];
  let removed = 0;
  for (const ch of s.challengers) {
    if (stepChallenger(s, ch, rng) === 'ok') survivors.push(ch);
    else removed += 1;
  }
  s.challengers = survivors;
  for (let i = 0; i < removed; i++) spawnReplacement(s, rng);
  while (s.challengers.length < MAX_CHALLENGERS && rng() < 0.05) spawnReplacement(s, rng);
}

export function runTicks(s: GameState, count: number, rng: Rng): void {
  for (let i = 0; i < count; i++) runTick(s, rng);
}
