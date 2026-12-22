import { bait, explore, leaveEncounter, setCompanion, throwOrb } from './explore';
import type { GameAction, GameState } from '../domain/types';
import { createInitialState } from '../data/seed';
import {
  assignCreature,
  buyAndAssign,
  buyCreature,
  unlockSpeed,
  buyAspirantSlot,
  unlock,
  levelUp,
  evolve,
  changeEliteType,
  upgradeElite,
  changeGymType,
  expandGymTeam,
  forgetMove,
  learnMove,
  placeGuard,
  setProfile,
  swapCreature,
  trainStat,
  removeGuard,
  swapGuard,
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
  if (action.type === 'dismissReward') return state.pendingReward ? { ...state, pendingReward: null } : state;

  const s = structuredClone(state);
  let ok = true;
  switch (action.type) {
    case 'assign':
      ok = assignCreature(s, action.creatureId, action.leaderId);
      break;
    case 'swapCreature':
      ok = swapCreature(s, action.outId, action.inId);
      break;
    case 'buyAndAssign':
      ok = buyAndAssign(s, action.catalogId, action.leaderId);
      break;
    case 'explore':
      ok = explore(s, action.zoneId);
      break;
    case 'throwOrb':
      ok = throwOrb(s, Math.random);
      break;
    case 'bait':
      ok = bait(s);
      break;
    case 'companion':
      ok = setCompanion(s, action.creatureId);
      break;
    case 'leaveEncounter':
      ok = leaveEncounter(s);
      break;
    case 'levelUp':
      ok = levelUp(s, action.creatureId);
      break;
    case 'evolve':
      ok = evolve(s, action.creatureId, action.speciesId);
      break;
    case 'unlock':
      ok = unlock(s, action.key);
      break;
    case 'buyAspirantSlot':
      ok = buyAspirantSlot(s);
      break;
    case 'unlockSpeed':
      ok = unlockSpeed(s, action.speed);
      break;
    case 'buyCreature':
      ok = buyCreature(s, action.catalogId);
      break;
    case 'upgradeElite':
      ok = upgradeElite(s, action.id);
      break;
    case 'changeEliteType':
      ok = changeEliteType(s, action.id, action.newType);
      break;
    case 'trainStat':
      ok = trainStat(s, action.creatureId, action.stat);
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
    case 'changeGymType':
      ok = changeGymType(s, action.gymId, action.newType);
      break;
    case 'expandGymTeam':
      ok = expandGymTeam(s, action.gymId);
      break;
    case 'learnMove':
      ok = learnMove(s, action.creatureId, action.moveType);
      break;
    case 'forgetMove':
      ok = forgetMove(s, action.creatureId, action.moveType);
      break;
    case 'setProfile':
      ok = setProfile(s, action.name, action.leagueName, action.avatar);
      break;
    case 'placeGuard':
      ok = placeGuard(s, action.creatureId, action.segment);
      break;
    case 'swapGuard':
      ok = swapGuard(s, action.outId, action.inId);
      break;
    case 'removeGuard':
      ok = removeGuard(s, action.creatureId);
      break;
    case 'tick':
      runTicks(s, action.count, Math.random);
      break;
  }
  return ok ? s : state;
}
