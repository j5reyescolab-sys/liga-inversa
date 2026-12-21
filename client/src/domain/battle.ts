// Motor de combate automático por turnos, criatura contra criatura. Puro: mismo estado + mismo RNG = mismo combate.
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
}

export interface BattleEvent {
  side: Side;
  actor: string;
  target: string;
  moveType: CreatureType;
  eff: number;
  dmg: number;
  ko: boolean;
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
  winner: Side;
  asp: TeamLine[];
  lg: TeamLine[];
  /** Cuántos bichos le quedaban en pie a cada bando al terminar. */
  left: { asp: number; lg: number };
  rounds: number;
  events: BattleEvent[];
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

export const hpPercent = (f: Fighter): number => Math.max(0, Math.round((f.hp / f.maxHp) * 100));

const MAX_EVENTS = 80;

/** El mejor ataque de `a` contra `d`: el de mayor eficacia (a igualdad, el de su propio tipo). */
function bestMove(a: Fighter, d: Fighter): { type: CreatureType; eff: number } {
  let best = { type: a.moves[0], eff: -1 };
  for (const m of a.moves) {
    const eff = typeMult(m, d.types);
    if (eff > best.eff || (eff === best.eff && a.types.includes(m))) best = { type: m, eff };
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

function hit(
  a: Fighter,
  d: Fighter,
  side: Side,
  rules: BattleRules,
  rng: () => number,
): BattleEvent {
  const move = bestMove(a, d);
  let eff = move.eff;
  // Resistencia del líder: aguanta mejor los golpes súper eficaces.
  if (side === 'asp' && eff > 1) eff = 1 + (eff - 1) * (1 - rules.lgResist);
  let stab = a.types.includes(move.type) ? 1.2 : 1;
  if (side === 'lg' && rules.lgSpecialty.type && a.types.includes(rules.lgSpecialty.type) && a.types.includes(move.type)) stab += rules.lgSpecialty.bonus;
  const base = (0.4 * a.level + 2) * 60 * (a.atk / Math.max(1, d.def)) / 50 + 2;
  const dmg = eff === 0 ? 0 : Math.max(1, Math.round(base * stab * eff * (0.85 + rng() * 0.15)));
  d.hp = Math.max(0, d.hp - dmg);
  return { side, actor: a.name, target: d.name, moveType: move.type, eff, dmg, ko: d.hp <= 0 };
}

/** Lucha hasta que un bando se queda sin bichos. Muta las copias de `asp` y `lg` que se le pasan. */
export function runBattle(
  asp: Fighter[],
  lg: Fighter[],
  rules: BattleRules,
  rng: () => number,
): Pick<BattleReport, 'winner' | 'left' | 'rounds' | 'events'> {
  const events: BattleEvent[] = [];
  let ai = 0;
  let li = 0;
  let rounds = 0;
  const alive = (t: Fighter[]) => t.filter((f) => f.hp > 0).length;

  while (ai >= 0 && li >= 0 && rounds < 300) {
    rounds++;
    const a = asp[ai];
    const l = lg[li];
    const aspFirst = a.spd > l.spd || (a.spd === l.spd && rng() < 0.5);
    const order: [Fighter, Fighter, Side][] = aspFirst ? [[a, l, 'asp'], [l, a, 'lg']] : [[l, a, 'lg'], [a, l, 'asp']];
    for (const [att, def, side] of order) {
      if (att.hp <= 0 || def.hp <= 0) continue;
      const e = hit(att, def, side, rules, rng);
      if (events.length < MAX_EVENTS) events.push(e);
      if (e.ko) break;
    }
    if (a.hp <= 0) ai = pickNext(asp, l, rules.aspChoose, rng);
    if (l.hp <= 0) li = pickNext(lg, a, rules.lgChoose, rng);
  }

  const aLeft = alive(asp);
  const lLeft = alive(lg);
  const winner: Side = lLeft === 0 ? 'asp' : aLeft === 0 ? 'lg' : aLeft / asp.length > lLeft / lg.length ? 'asp' : 'lg';
  return { winner, left: { asp: aLeft, lg: lLeft }, rounds, events };
}
