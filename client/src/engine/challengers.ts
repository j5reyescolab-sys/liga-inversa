import { CATALOG, catalogById } from '../data/catalog';
import type { CatalogEntry } from '../data/catalog';
import { aspirantLevel } from '../domain/formulas';
import { ratioVs, typesOf } from '../domain/typechart';
import type { Defender } from '../domain/typechart';
import type { Challenger, ChallengerCreature, GameState } from '../domain/types';

const FIRST = ['Ilan', 'Marlo', 'Brisa', 'Taro', 'Yara', 'Quirón', 'Nadia', 'Leto', 'Samira', 'Orso', 'Elia', 'Kiro', 'Dalia', 'Bruno', 'Vera', 'Axel'];
const EPITHET = ['el Errante', 'la Tenaz', 'sin Medallas', 'del Páramo', 'la Veloz', 'el Imparable', 'de Cuatro Vientos', 'la Intrépida', 'el Novato', 'del Puerto'];

const pick = <T,>(arr: T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)];

// ---- Regiones: el grupo de bichos disponible crece al avanzar ---------------------
/** Región de una etapa: 0 = gimnasios 1-3, 1 = gimnasios 4-6, 2 = gimnasios 7-8 y Alto Mando I, 3 = el resto. */
export const regionOf = (stage: number): number => (stage <= 2 ? 0 : stage <= 5 ? 1 : stage <= 8 ? 2 : 3);
/** Bichos entre los que puede elegir un aspirante en cada región (máximo 10 en la primera). */
export const REGION_POOL_SIZE = [10, 30, 75, 151];
/** Tamaño del equipo que saca al combate en cada región. */
export const regionTeamSize = (stage: number): number => 3 + regionOf(stage);

function randomSpecies(exclude: Set<string>, rng: () => number): CatalogEntry {
  const options = CATALOG.filter((e) => !exclude.has(e.id));
  return pick(options, rng);
}

/** Añade especies al grupo hasta el tamaño de la región. */
export function growPool(ch: Challenger, rng: () => number): void {
  const target = REGION_POOL_SIZE[regionOf(Math.min(ch.stage, 12))];
  const have = new Set(ch.pool);
  while (ch.pool.length < target && have.size < CATALOG.length) {
    const e = randomSpecies(have, rng);
    have.add(e.id);
    ch.pool.push(e.id);
  }
}

const toMember = (e: CatalogEntry, level: number): ChallengerCreature => ({ speciesId: e.id, name: e.name, type: e.type, type2: e.type2, level });

/**
 * Elige el equipo para enfrentarse a una defensa, solo entre los bichos de su grupo.
 * Los aspirantes más hábiles eligen mejor; los novatos se despistan entre más candidatos.
 */
export function pickTeam(ch: Challenger, defs: Defender[], size: number, rng: () => number): ChallengerCreature[] {
  const level = aspirantLevel(Math.min(ch.stage, 12), ch.difficulty);
  const ranked = ch.pool
    .map((id) => catalogById(id))
    .filter((e): e is CatalogEntry => !!e)
    .sort((a, b) => ratioVs(typesOf(a), defs) - ratioVs(typesOf(b), defs));
  const window = Math.max(size, Math.round(size + (11 - ch.difficulty) / 2));
  const candidates = ranked.slice(0, window);
  const team: CatalogEntry[] = [];
  while (team.length < size && candidates.length) team.push(candidates.splice(Math.floor(rng() * Math.min(candidates.length, 3 + (10 - ch.difficulty) / 3)), 1)[0]);
  return team.map((e) => toMember(e, level));
}

export function createChallenger(state: GameState, rng: () => number, difficulty: number): Challenger {
  state.challengerCounter += 1;
  const ch: Challenger = {
    id: `ch-${state.challengerCounter}`,
    name: `${pick(FIRST, rng)} ${pick(EPITHET, rng)}`,
    title: difficulty >= 7 ? 'Prodigio' : difficulty >= 4 ? 'Veterano' : 'Aspirante',
    difficulty,
    look: { skin: Math.floor(rng() * 4), hair: Math.floor(rng() * 360), style: Math.floor(rng() * 4) },
    team: [],
    stage: 0,
    maxStage: 0,
    status: 'avanzando',
    statusTicks: 0,
    ticksActive: 0,
    attempts: 0,
    defeats: 0,
    scoutSig: '',
    crossed: 0,
    fated: false,
    skill: 0.92 + rng() * 0.16,
    pool: [],
  };
  growPool(ch, rng);
  ch.team = pickTeam(ch, [], 3, rng);
  return ch;
}

const EVOLVE_AT = [0, 24, 42, 58];

/** Evoluciona a quien tenga nivel para ello. Devuelve los cambios (de, a). */
export function evolveTeam(ch: Challenger, level: number): [string, string][] {
  const changes: [string, string][] = [];
  ch.team = ch.team.map((m) => {
    const e = catalogById(m.speciesId);
    if (!e) return m;
    const nextNo = e.family.find((no) => CATALOG.find((x) => x.no === no)!.stage === e.stage + 1);
    const next = CATALOG.find((x) => x.no === nextNo);
    if (!next || level < EVOLVE_AT[next.stage] || next.rarity === 'legendaria' || ch.team.some((o) => o.speciesId === next.id)) return m;
    changes.push([e.name, next.name]);
    ch.pool = ch.pool.includes(next.id) ? ch.pool : [...ch.pool, next.id];
    return toMember(next, m.level);
  });
  return changes;
}
