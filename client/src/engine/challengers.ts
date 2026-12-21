import { CREATURE_TYPES } from '../domain/constants';
import type { Challenger, ChallengerCreature, GameState } from '../domain/types';

const FIRST = ['Ilan', 'Marlo', 'Brisa', 'Taro', 'Yara', 'Quirón', 'Nadia', 'Leto', 'Samira', 'Orso', 'Elia', 'Kiro', 'Dalia', 'Bruno', 'Vera', 'Axel'];
const EPITHET = ['el Errante', 'la Tenaz', 'sin Medallas', 'del Páramo', 'la Veloz', 'el Imparable', 'de Cuatro Vientos', 'la Intrépida', 'el Novato', 'del Puerto'];
const BEASTS = ['Zarpín', 'Colmilo', 'Ratuxo', 'Pluvia', 'Ferrón', 'Lumía', 'Zumbo', 'Grisol', 'Tartax', 'Ondino', 'Rocal', 'Silfo'];

const pick = <T,>(arr: T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)];

/** Poder total aproximado de un aspirante según su dificultad (1-10). */
export const challengerTargetPower = (difficulty: number) => 500 + difficulty * 260;

export function createChallenger(state: GameState, rng: () => number, difficulty: number): Challenger {
  state.challengerCounter += 1;
  const total = challengerTargetPower(difficulty);
  const team: ChallengerCreature[] = Array.from({ length: 3 }, () => ({
    name: pick(BEASTS, rng),
    type: pick(CREATURE_TYPES, rng),
    level: difficulty * 3 + Math.floor(rng() * 4),
    power: Math.round((total / 3) * (0.9 + rng() * 0.2)),
  }));
  return {
    id: `ch-${state.challengerCounter}`,
    name: `${pick(FIRST, rng)} ${pick(EPITHET, rng)}`,
    title: difficulty >= 7 ? 'Prodigio' : difficulty >= 4 ? 'Veterano' : 'Aspirante',
    difficulty,
    look: { skin: Math.floor(rng() * 4), hair: Math.floor(rng() * 360), style: Math.floor(rng() * 4) },
    team,
    stage: 0,
    maxStage: 0,
    status: 'avanzando',
    statusTicks: 0,
    ticksActive: 0,
    attempts: 0,
    defeats: 0,
  };
}
