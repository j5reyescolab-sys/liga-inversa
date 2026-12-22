// Motor de combate automático: los dos Kurimons atacan a la vez y aguanta el que sobreviva. Puro: mismo estado + mismo RNG = mismo combate.
import { typeMult } from './typechart';
import type { CreatureType } from './types';

export type Side = 'asp' | 'lg';

export interface Fighter {
  name: string;
  /** Uno o dos tipos. */
  types: CreatureType[];
  moves: CreatureType[];
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  sat: number;
  sdf: number;
  /** Extra de sus golpes súper eficaces (función "especialista"). */
  superBonus?: number;
}

/** Un golpe: con qué tipo, lo eficaz que ha sido y el daño (0 si el rival lo esquiva o es inmune). */
export interface Hit {
  move: CreatureType;
  eff: number;
  dmg: number;
  dodged: boolean;
}

/** Un choque: los dos Kurimons en pie atacan a la vez. */
export interface BattleRound {
  /** Posición en su equipo de quien pelea por el aspirante y por la Liga. */
  a: number;
  l: number;
  aHit: Hit;
  lHit: Hit;
  /** Vida (0-100) de cada uno después del choque. */
  aHp: number;
  lHp: number;
}

export interface TeamLine {
  name: string;
  type: CreatureType;
  type2?: CreatureType;
  level: number;
}

export interface BattleReport {
  id: string;
  kind: 'gym' | 'elite' | 'champion' | 'mini';
  place: string;
  challenger: string;
  challengerId: string;
  winner: Side;
  asp: TeamLine[];
  lg: TeamLine[];
  /** Cuántos bichos le quedaban en pie a cada bando al terminar. */
  left: { asp: number; lg: number };
  rounds: number;
  log: BattleRound[];
}

/** Cómo juega cada bando: el aspirante según su habilidad y la Liga según su líder. */
export interface BattleRules {
  /** Probabilidad (0-1) de que el aspirante saque a su mejor bicho contra el rival. */
  aspChoose: number;
  /** Probabilidad (0-1) de que la Liga acierte con su relevo (estrategia del líder). */
  lgChoose: number;
  /** Reducción del daño súper eficaz que recibe la Liga (resistencia del líder), 0-0,5. */
  lgResist: number;
  /** Bonus de ataque por tipo propio de la Liga cuando coincide con el líder (carisma). */
  lgSpecialty: { type: CreatureType | null; bonus: number };
}

export const hpPercent = (f: Fighter): number => (f.hp <= 0 ? 0 : Math.max(1, Math.round((f.hp / f.maxHp) * 100)));

const MAX_LOG = 80;

/** Los ataques de estos tipos usan ataque y defensa especiales; el resto, los físicos. */
export const SPECIAL_TYPES: CreatureType[] = ['fuego', 'agua', 'planta', 'electrico', 'hielo', 'psiquico', 'dragon', 'siniestro', 'hada'];
const power = (a: Fighter, d: Fighter, m: CreatureType): number =>
  SPECIAL_TYPES.includes(m) ? a.sat / Math.max(1, d.sdf) : a.atk / Math.max(1, d.def);

/** El mejor ataque de `a` contra `d`: el que más daño promete (a igualdad, el de su propio tipo). */
function bestMove(a: Fighter, d: Fighter): { type: CreatureType; eff: number } {
  let best = { type: a.moves[0], eff: 0, score: -1 };
  for (const m of a.moves) {
    const eff = typeMult(m, d.types);
    const score = eff * power(a, d, m) * (a.types.includes(m) ? 1.2 : 1);
    if (score > best.score) best = { type: m, eff, score };
  }
  return best;
}

/** Cuánto le conviene a `a` enfrentarse a `d` (para elegir quién sale). */
const matchupScore = (a: Fighter, d: Fighter): number =>
  bestMove(a, d).eff / Math.max(0.25, bestMove(d, a).eff) + (a.hp / a.maxHp) * 0.3;

/** Índice del bicho vivo que mejor encaja contra `foe`. */
export function bestMatchIndex(team: Fighter[], foe: Fighter): number {
  const alive = team.map((f, i) => ({ f, i })).filter((x) => x.f.hp > 0);
  return alive.length ? alive.sort((x, y) => matchupScore(y.f, foe) - matchupScore(x.f, foe))[0].i : -1;
}

function pickNext(team: Fighter[], foe: Fighter, chooseBest: number, rng: () => number): number {
  const alive = team.map((f, i) => ({ f, i })).filter((x) => x.f.hp > 0);
  if (alive.length === 0) return -1;
  if (rng() < chooseBest) return alive.sort((x, y) => matchupScore(y.f, foe) - matchupScore(x.f, foe))[0].i;
  return alive[0].i;
}

/** Calcula un golpe sin aplicarlo: el daño de los dos se aplica a la vez. */
function hit(a: Fighter, d: Fighter, side: Side, rules: BattleRules, rng: () => number): Hit {
  const move = bestMove(a, d);
  let eff = move.eff;
  // Resistencia del líder: aguanta mejor los golpes súper eficaces.
  if (eff > 1) eff *= a.superBonus ?? 1;
  if (side === 'asp' && eff > 1) eff = 1 + (eff - 1) * (1 - rules.lgResist);
  let stab = a.types.includes(move.type) ? 1.2 : 1;
  if (side === 'lg' && rules.lgSpecialty.type && a.types.includes(rules.lgSpecialty.type) && a.types.includes(move.type)) stab += rules.lgSpecialty.bonus;
  // La velocidad sirve para esquivar: cuanto más rápido es el rival que el atacante, más probable (máx. 20%).
  const dodged = rng() < Math.max(0, Math.min(0.2, ((d.spd - a.spd) / d.spd) * 0.5));
  const base = (0.4 * a.level + 2) * 60 * power(a, d, move.type) / 50 + 2;
  const dmg = dodged || eff === 0 ? 0 : Math.max(1, Math.round(base * stab * eff * (0.85 + rng() * 0.15)));
  return { move: move.type, eff: move.eff, dmg, dodged };
}

/** Lucha hasta que un bando se queda sin Kurimons. Muta las copias de `asp` y `lg` que se le pasan. */
export function runBattle(
  asp: Fighter[],
  lg: Fighter[],
  rules: BattleRules,
  rng: () => number,
): Pick<BattleReport, 'winner' | 'left' | 'rounds' | 'log'> {
  const log: BattleRound[] = [];
  let ai = 0;
  let li = 0;
  let rounds = 0;
  const alive = (t: Fighter[]) => t.filter((f) => f.hp > 0).length;

  while (ai >= 0 && li >= 0 && rounds < 300) {
    rounds++;
    const a = asp[ai];
    const l = lg[li];
    const aHit = hit(a, l, 'asp', rules, rng);
    const lHit = hit(l, a, 'lg', rules, rng);
    l.hp = Math.max(0, l.hp - aHit.dmg);
    a.hp = Math.max(0, a.hp - lHit.dmg);
    if (log.length < MAX_LOG) log.push({ a: ai, l: li, aHit, lHit, aHp: hpPercent(a), lHp: hpPercent(l) });
    // Los relevos se eligen mirando a quién hay delante.
    if (a.hp <= 0) ai = pickNext(asp, l, rules.aspChoose, rng);
    if (l.hp <= 0) li = pickNext(lg, a, rules.lgChoose, rng);
  }

  const aLeft = alive(asp);
  const lLeft = alive(lg);
  // Si caen los dos últimos a la vez, gana quien defiende.
  const winner: Side = aLeft === 0 ? 'lg' : lLeft === 0 ? 'asp' : aLeft / asp.length > lLeft / lg.length ? 'asp' : 'lg';
  return { winner, left: { asp: aLeft, lg: lLeft }, rounds, log };
}
