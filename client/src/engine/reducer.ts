import type { GameAction, GameState } from '../domain/types';
import { createInitialState } from '../data/seed';
import {
  assignCreature,
  fortifyGym,
  trainCreature,
  trainLeaderStat,
  unassignCreature,
  upgradeGym,
  upgradeLeader,
} from './actions';
import { runTicks } from './simulation';

/** Reducer puro (salvo el RNG). Cada acción trabaja sobre una copia y se descarta si no es válida. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === 'reset') return createInitialState();

  const s = structuredClone(state);
  let ok = true;
  switch (action.type) {
    case 'assign':
      ok = assignCreature(s, action.creatureId, action.leaderId);
      break;
    case 'unassign':
      ok = unassignCreature(s, action.creatureId);
      break;
    case 'upgradeGym':
      ok = upgradeGym(s, action.gymId);
      break;
    case 'fortifyGym':
      ok = fortifyGym(s, action.gymId);
      break;
    case 'upgradeLeader':
      ok = upgradeLeader(s, action.leaderId);
      break;
    case 'trainLeaderStat':
      ok = trainLeaderStat(s, action.leaderId, action.stat);
      break;
    case 'trainCreature':
      ok = trainCreature(s, action.creatureId);
      break;
    case 'tick':
      runTicks(s, action.count, Math.random);
      break;
  }
  return ok ? s : state;
}
