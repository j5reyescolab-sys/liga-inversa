import { fortDefense } from '../domain/forts';
// Construye los luchadores de cada bando y resuelve los combates del juego.
import { bestMatchIndex, runBattle } from '../domain/battle';
import type { BattleReport, BattleRules, Fighter, TeamLine } from '../domain/battle';
import { stageLevel, STAGE_NAMES } from '../domain/constants';
import { catalogById, kurimonByName, speciesStats } from '../data/catalog';
import { ROLES, roleOf } from '../data/roles';
import { ratioVs, typesOf } from '../domain/typechart';
import {
  challengerLevel,
  leaderBoost,
  leaderCreatures,
  relayChance,
  superEffectiveResist,
  specialtyBonus,
} from '../domain/formulas';
import type { Challenger, Creature, CreatureType, GameState, Gym, Leader, Stats } from '../domain/types';

/** Estadística de referencia según nivel: el nivel manda sobre todo lo demás. */
const scale = (level: number) => 10 + 1.6 * level;
const sum = (s: Stats) => s.hp + s.atk + s.def + s.spd + s.sat + s.sdf;

function build(name: string, types: CreatureType[], moves: CreatureType[], level: number, stats: Stats, base: Stats, q: number): Fighter {
  // La media de las seis estadísticas la marca el nivel; el reparto, la especie y el entrenamiento.
  const k = (scale(level) * 6 * q) / sum(base);
  const role = ROLES[roleOf(kurimonByName(name)?.no ?? 0, base)];
  const v = (key: keyof Stats) => stats[key] * (role.mods[key] ?? 1);
  const maxHp = Math.round(2.5 * v('hp') * k + 2 * level);
  return { name, types, moves: [...new Set([...types, ...moves])], level, hp: maxHp, maxHp, atk: v('atk') * k, def: v('def') * k, spd: v('spd') * k, sat: v('sat') * k, sdf: v('sdf') * k, superBonus: role.superBonus };
}

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);


/** Tipos de un miembro del Alto Mando o del Campeón: los de su Kurimon. */
const eliteTypes = (m: { name: string; type: CreatureType }): CreatureType[] => {
  const e = kurimonByName(m.name);
  return e ? typesOf(e) : [m.type];
};

const line = (f: Fighter): TeamLine => ({ name: f.name, type: f.types[0], type2: f.types[1], level: f.level });

// ---- Liga ------------------------------------------------------------------------

function creatureFighter(c: Creature, level: number, q: number): Fighter {
  const base = speciesStats(c.name, c.type, c.rarity);
  // Nivel y entrenamiento dan ventaja sobre la especie, hasta un +50%.
  const trim = Math.min(1, (1.5 * sum(base)) / sum(c.stats));
  return build(c.name, typesOf(c), c.moves, level, c.stats, base, q * trim);
}

const leaderRules = (l: Leader | null): BattleRules => ({
  aspChoose: 0.7,
  lgChoose: l ? relayChance(l) : 0.7,
  lgResist: l ? superEffectiveResist(l) : 0.16,
  lgSpecialty: l ? { type: l.specialty, bonus: specialtyBonus(l) } : { type: null, bonus: 0 },
});

export interface Side {
  fighters: Fighter[];
  rules: BattleRules;
  kind: BattleReport['kind'];
  place: string;
}

/** Quién defiende en una etapa (0-7 gimnasios, 8-11 Alto Mando, 12 Campeón). */
export function leagueSide(s: GameState, stage: number): Side {
  if (stage < 8) {
    const g = s.gyms.find((x) => x.number === stage + 1) as Gym;
    const l = s.leaders.find((x) => x.id === g.leaderId) ?? null;
    // La calidad del equipo se nota en los bichos: nivel del gimnasio + fortificación + líder.
    const boost = 1 + (l ? leaderBoost(l) : 0);
    const fighters = l ? leaderCreatures(s, l).map((c) => creatureFighter(c, g.level, boost)) : [];
    return { fighters, rules: leaderRules(l), kind: 'gym', place: g.name };
  }
  const base = leaderRules(null);
  if (stage < 12) {
    const e = s.elite[stage - 8];
    const fighters = e.team.map((m, i) => {
      const st = speciesStats(m.name, m.type, 'epica');
      return build(m.name, eliteTypes(m), [], e.level - i, st, st, 1.15);
    });
    return { fighters, rules: base, kind: 'elite', place: `Alto Mando · ${e.name}` };
  }
  const fighters = s.champion.team.map((m, i) => {
    const st = speciesStats(m.name, m.type, 'epica');
    return build(m.name, eliteTypes(m), [], s.champion.level - (i > 0 ? 1 : 0), st, st, 1.15);
  });
  return { fighters, rules: base, kind: 'champion', place: `Campeón · ${s.player.name}` };
}

// ---- Aspirantes -------------------------------------------------------------------

export function aspirantFighters(ch: Challenger): Fighter[] {
  const lvl = challengerLevel(ch);
  const q = ch.skill * (1 + Math.min(0.2, 0.02 * ch.defeats)) * (ch.fated ? 1.6 : 1);
  return ch.team.map((m) => {
    const entry = catalogById(m.speciesId);
    const st = entry?.stats ?? speciesStats(m.name, m.type, 'comun');
    return build(m.name, typesOf(m), [], lvl, st, st, q);
  });
}

/** En un gimnasio el aspirante saca como mucho 3; si amplías tu equipo, le superas en número. */
const GYM_ASPIRANT_CAP = 3;

/**
 * Los que saltan al combate: tantos como defensores (nunca más), elegidos de su equipo
 * por lo bien que les va contra esa defensa.
 */
function lineup(ch: Challenger, defenders: Fighter[], stage: number): Fighter[] {
  const size = stage < 8 ? Math.min(GYM_ASPIRANT_CAP, defenders.length) : defenders.length;
  const defs = defenders.map((d) => ({ types: d.types, moves: d.moves }));
  return aspirantFighters(ch)
    .map((f) => ({ f, r: ratioVs(f.types, defs) }))
    .sort((x, y) => x.r - y.r)
    .slice(0, size)
    .map((x) => x.f);
}

const aspRulesChoose = (ch: Challenger) => Math.min(1, 0.5 + 0.05 * ch.difficulty);

// ---- Combates ---------------------------------------------------------------------

let reportCounter = 0;

function store(s: GameState, r: BattleReport) {
  s.battles.unshift(r);
  if (s.battles.length > 12) s.battles.length = 12;
}

/** Combate completo de un aspirante contra una etapa. Guarda el informe y devuelve si ganó el aspirante. */
export function fightStage(s: GameState, ch: Challenger, rng: () => number): boolean {
  const side = obstacleSide(s, ch);
  const lg = side.fighters;
  if (lg.length === 0) return true;
  const asp = lineup(ch, lg, ch.stage);
  const rules = { ...side.rules, aspChoose: aspRulesChoose(ch) };
  const res = runBattle(asp, lg.map((f) => ({ ...f })), rules, rng);
  let winner = res.winner;
  if (ch.fated && winner === 'lg') winner = 'asp'; // el aspirante del tutorial siempre gana
  reportCounter += 1;
  store(s, {
    id: `bt-${s.tick}-${reportCounter}`,
    kind: side.kind,
    place: side.place,
    challenger: ch.name,
    challengerId: ch.id,
    winner,
    asp: asp.map(line),
    lg: lg.map(line),
    left: res.left,
    rounds: res.rounds,
    log: res.log,
  });
  return winner === 'asp';
}

/** Lo que tiene que ganar ahora en un gimnasio fortificado, o el líder si ya no quedan refuerzos. */
function obstacleSide(s: GameState, ch: Challenger): Side {
  const stage = Math.min(ch.stage, 12);
  const g = stage < 8 ? s.gyms.find((x) => x.number === stage + 1) : undefined;
  const fort = ch.fort ?? 0;
  if (!g || fort >= g.fortification) return leagueSide(s, stage);
  const d = fortDefense(g, fort + 1);
  const fighters = d.team.map((e) => build(e.name, typesOf(e), [], d.level, e.stats, e.stats, 1));
  return { fighters, rules: leaderRules(null), kind: 'gym', place: `${g.name} · ${d.name}` };
}

/** Mini combate en el camino: el aspirante saca a su mejor bicho contra el guardián. */
export function fightGuard(s: GameState, ch: Challenger, guard: Creature, rng: () => number): boolean {
  const seg = guard.guardSegment ?? 1;
  const level = Math.round(stageLevel(seg) * 0.85);
  const q = (1 + 0.025 * 0) * 1;
  const g = creatureFighter(guard, level, q);
  const asp = aspirantFighters(ch);
  const best = rng() < aspRulesChoose(ch) ? bestMatchIndex(asp, g) : -1;
  const chosen = asp[best >= 0 ? best : Math.floor(rng() * asp.length)];
  const res = runBattle([chosen], [g], { ...leaderRules(null), aspChoose: 1 }, rng);
  const winner = ch.fated ? 'asp' : res.winner;
  reportCounter += 1;
  store(s, {
    id: `bt-${s.tick}-${reportCounter}`,
    kind: 'mini',
    place: `Camino a ${STAGE_NAMES[seg]}`,
    challenger: ch.name,
    challengerId: ch.id,
    winner,
    asp: [line(chosen)],
    lg: [line(g)],
    left: res.left,
    rounds: res.rounds,
    log: res.log,
  });
  return winner === 'asp';
}

/** Probabilidad aproximada de que el aspirante supere su obstáculo actual (muchas simulaciones rápidas). */
export function estimateWinChance(s: GameState, ch: Challenger, runs = 20): number {
  let seed = hash(ch.id) + s.tick;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let wins = 0;
  const side = obstacleSide(s, ch);
  if (side.fighters.length === 0) return 1;
  for (let i = 0; i < runs; i++) {
    const lg = side.fighters.map((f) => ({ ...f }));
    const asp = lineup(ch, lg, Math.min(ch.stage, 12));
    const res = runBattle(asp, lg, { ...side.rules, aspChoose: aspRulesChoose(ch) }, rng);
    if (res.winner === 'asp') wins++;
  }
  return wins / runs;
}

