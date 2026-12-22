// Simulación de la Liga: aspirantes NPC que avanzan, se adaptan y combaten (engine/fighters.ts).
import { ADAPT_TICKS, ARRIVAL_DELAY, CROSS_TICKS, STAGE_COUNT, STAGE_NAMES, clearGems, clearGold, clearsForSlot, giveUpGold, GIVEUPS_PER_GEM, ASPIRANT_SLOT_COSTS } from '../domain/constants';
import {
  challengerLevel,
  currentDefenders,
  defendersAtStage,
  defenseSignature,
  pendingGuard,
  typeAdvantage,
} from '../domain/formulas';
import type { Challenger, GameState } from '../domain/types';
import { addCreatureXp, addLeaderXp, tickTraining } from './actions';
import { createChallenger, evolveTeam as evolve, growPool, pickTeam, regionTeamSize } from './challengers';
import { fightGuard, fightStage } from './fighters';
import { pushLog } from './log';
import { tickExpedition } from './explore';

const BATTLE_TICKS = 6;
const RECOVER_TICKS = 8;
/** Paciencia de un aspirante: los más hábiles aguantan más derrotas. */
const maxDefeats = (ch: Challenger) => 3 + Math.floor(ch.difficulty / 3);
export type Rng = () => number;

/** Los Kurimons del aspirante evolucionan al alcanzar el nivel. */
function evolveTeam(s: GameState, ch: Challenger) {
  for (const [from, to] of evolve(ch, challengerLevel(ch))) pushLog(s, 'avance', `${from} de ${ch.name} evoluciona a ${to}.`);
}

function spawnReplacement(s: GameState, rng: Rng) {
  // Los aspirantes que llegan son más hábiles con el tiempo (+1 por hora de juego) y con cada 10 superaciones (máx. dificultad 10).
  const base = Math.max(1, Math.min(8, 2 + Math.floor(s.tick / 1800) + Math.floor(s.totals.leagueBreaches / 10)));
  const difficulty = Math.max(1, Math.min(10, base + Math.floor(rng() * 4) - 1));
  const ch = createChallenger(s, rng, difficulty);
  s.challengers.push(ch);
  pushLog(s, 'sistema', `${ch.name} (${ch.title}) llega a la Liga.`);
}

function giveUp(s: GameState, ch: Challenger) {
  s.totals.challengersDefeated += 1;
  const minutes = (ch.ticksActive * 2) / 60;
  const oro = giveUpGold(ch.difficulty, minutes);
  const gemas = s.totals.challengersDefeated % GIVEUPS_PER_GEM === 0 ? 1 : 0;
  s.resources.oro += oro;
  s.resources.gemas += gemas;
  pushLog(s, 'defensa', `${ch.name} se rinde tras ${ch.defeats} derrotas. Recibes ${oro} de oro${gemas ? ' y 1 gema' : ''}.`);
}

function rewardDefense(s: GameState, ch: Challenger) {
  const stage = ch.stage;
  if (stage < 8) {
    const gym = s.gyms.find((g) => g.number === stage + 1)!;
    gym.defensesWon += 1;
    const ld = s.leaders.find((l) => l.id === gym.leaderId);
    if (ld) {
      if (addLeaderXp(ld, 12 + ch.difficulty * 2)) pushLog(s, 'mejora', `${ld.name} sube al nivel ${ld.level} tras defender el gimnasio.`);
      for (const id of ld.creatureIds) {
        const cr = s.creatures.find((c) => c.id === id);
        if (cr) addCreatureXp(cr, 6);
      }
    }
  }
  s.resources.honor += 1;
  s.totals.defensesWon += 1;
}

function stepChallenger(s: GameState, ch: Challenger, rng: Rng): 'ok' | 'removed' {
  ch.ticksActive += 1;
  const lvl = challengerLevel(ch);
  for (const m of ch.team) m.level = lvl;
  if (ch.status === 'recuperando') {
    ch.statusTicks -= 1;
    if (ch.statusTicks <= 0) ch.status = 'avanzando';
    return 'ok';
  }
  if (ch.status === 'adaptando') {
    ch.statusTicks -= 1;
    if (ch.statusTicks <= 0) {
      const defs = currentDefenders(s, ch);
      ch.team = pickTeam(ch, defs, regionTeamSize(ch.stage), rng);
      evolveTeam(s, ch);
      ch.status = 'avanzando';
      pushLog(s, 'sistema', `${ch.name} termina de reorganizar su equipo (${ch.team.map((m) => m.name).join(', ')}) para ${pendingGuard(s, ch) ? 'el camino' : STAGE_NAMES[ch.stage]}.`);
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
    if (fightGuard(s, ch, guard, rng)) {
      ch.crossed = ch.stage;
      ch.status = 'avanzando';
      addCreatureXp(guard, 8);
      pushLog(s, 'avance', `${ch.name} se abre paso ante ${guard.name} en el camino a ${STAGE_NAMES[ch.stage]}.`);
    } else {
      ch.defeats += 1;
        addCreatureXp(guard, 14);
      s.resources.honor += 1;
      pushLog(s, 'defensa', `${guard.name} frena a ${ch.name} en el camino a ${STAGE_NAMES[ch.stage]}.`);
      if (ch.defeats >= maxDefeats(ch)) {
  giveUp(s, ch);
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

  const stageName = STAGE_NAMES[ch.stage];
  const gym = ch.stage < 8 ? s.gyms.find((g) => g.number === ch.stage + 1) : undefined;
  const fort = ch.fort ?? 0;
  const inFort = !!gym && fort < gym.fortification;
  if (fightStage(s, ch, rng)) {
    if (gym && inFort) {
      // Ha pasado un refuerzo: todavía no ha llegado al líder.
      ch.fort = fort + 1;
      ch.status = 'avanzando';
      pushLog(s, 'avance', `${ch.name} rompe la defensa ${fort + 1} de ${gym.name}.`);
      return 'ok';
    }
    ch.fort = 0;
    if (gym) gym.breaches += 1;
    ch.stage += 1;
    ch.maxStage = Math.max(ch.maxStage, ch.stage);
    ch.status = 'avanzando';
    if (ch.stage < STAGE_COUNT) {
      // Al cambiar de región ve más bichos y puede sacar un equipo mayor.
      growPool(ch, rng);
      if (ch.team.length < regionTeamSize(ch.stage)) ch.team = pickTeam(ch, defendersAtStage(s, ch.stage), regionTeamSize(ch.stage), rng);
      evolveTeam(s, ch);
    }
    if (ch.stage >= STAGE_COUNT) {
      s.totals.leagueBreaches += 1;
      s.totals.clearTicksTotal += ch.ticksActive;
      s.totals.fastestClear = s.totals.fastestClear === null ? ch.ticksActive : Math.min(s.totals.fastestClear, ch.ticksActive);
      s.resources.honor = Math.max(0, s.resources.honor - 15);
      const minutes = (ch.ticksActive * 2) / 60;
      const oro = clearGold(minutes, ch.difficulty);
      const gemas = clearGems(minutes);
      s.resources.oro += oro;
      s.resources.gemas += gemas;
      const clears = s.totals.leagueBreaches;
      s.pendingReward = {
        challenger: ch.name,
        kind: 'clear',
        oro,
        gemas,
        ticks: ch.ticksActive,
        unlocked: Object.keys(ASPIRANT_SLOT_COSTS).map(Number).filter((n) => clearsForSlot(n) === clears && n > s.aspirantSlots).map((n) => `Más aspirantes: ${n} a la vez (se compra en Aspirantes)`),
      };
      pushLog(s, 'liga', `¡${ch.name} ha superado la Liga entera! Te deja ${oro} de oro y ${gemas} ${gemas === 1 ? 'gema' : 'gemas'}.`);
      return 'removed';
    }
    pushLog(s, ch.stage >= 8 ? 'derrota' : 'avance', `${ch.name} supera ${stageName} y avanza hacia ${STAGE_NAMES[ch.stage]}.`);
  } else {
    rewardDefense(s, ch);
    ch.defeats += 1;
    evolveTeam(s, ch);
    pushLog(s, 'defensa', `${stageName} resiste el asalto de ${ch.name}.`);
    if (ch.defeats >= maxDefeats(ch)) {
      giveUp(s, ch);
      return 'removed';
    }
    ch.status = 'recuperando';
    ch.statusTicks = RECOVER_TICKS;
  }
  return 'ok';
}

/** Un tick de juego: entrenamiento, aspirantes y llegada de nuevos. Muta `s`. */
export function runTick(s: GameState, rng: Rng): void {
  s.tick += 1;
  tickTraining(s);
  tickExpedition(s, rng);

  const survivors: Challenger[] = [];
  for (const ch of s.challengers) {
    if (stepChallenger(s, ch, rng) === 'ok') survivors.push(ch);
  }
  s.challengers = survivors;

  // Los aspirantes llegan de uno en uno, con una pausa para que prepares la Liga.
  if (s.challengers.length < s.aspirantSlots) {
    if (s.nextArrival <= 0) s.nextArrival = ARRIVAL_DELAY;
    else if (--s.nextArrival === 0) spawnReplacement(s, rng);
  } else {
    s.nextArrival = 0;
  }
}

export function runTicks(s: GameState, count: number, rng: Rng): void {
  for (let i = 0; i < count; i++) runTick(s, rng);
}
