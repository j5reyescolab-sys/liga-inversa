// Banco de pruebas de equilibrio: `npx tsx tools/balance.ts`
// Simula 4 horas de campaña (aspirantes uno a uno, gemas solo al ser superado) con tres bots.
import { createInitialState } from '../src/data/seed';
import { runTick } from '../src/engine/simulation';
import { gameReducer } from '../src/engine/reducer';
import { CREATURE_TYPES } from '../src/domain/constants';
import { eliteMaxLevel, eliteUpgradeCost, gymUpgradeCost, gymFortifyCost, leaderUpgradeCost, leaderStatCost, statTrainCost, learnMoveCost, teamExpandCost } from '../src/domain/formulas';
import type { GameAction, GameState } from '../src/domain/types';

const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

type Bot = (s: GameState) => GameState;
const passive: Bot = (s) => s;

function spendCheapest(s: GameState, strategic: boolean): GameState {
  for (let i = 0; i < 20; i++) {
    const opts: { cost: number; a: GameAction; pri: number }[] = [];
    // Las gemas se gastan en abrir: nivel, ataques, Kurimons y después lo demás.
    for (const k of [...(['nivel', 'ataques', 'kurimons'] as const).flatMap((p) => s.gyms.map((g) => `${g.id}:${p}`)), 'altomando', 'camino'])
      opts.push({ pri: -2, cost: 0, a: { type: 'unlock', key: k } });
    opts.push({ pri: -1, cost: 0, a: { type: 'buyAspirantSlot' } });
    for (const g of s.gyms) {
      opts.push({ pri: 0, cost: gymUpgradeCost(g).oro ?? 0, a: { type: 'upgradeGym', gymId: g.id } });
      opts.push({ pri: 1, cost: gymFortifyCost(g).oro ?? 0, a: { type: 'fortifyGym', gymId: g.id } });
      if (strategic) opts.push({ pri: 3, cost: teamExpandCost(g).gemas ?? 0, a: { type: 'expandGymTeam', gymId: g.id } });
    }
    for (const e of s.elite) if (e.level < eliteMaxLevel(e.id)) opts.push({ pri: 2, cost: eliteUpgradeCost(e.level).oro ?? 0, a: { type: 'upgradeElite', id: e.id } });
    if (s.champion.level < eliteMaxLevel('champion')) opts.push({ pri: 1, cost: eliteUpgradeCost(s.champion.level).oro ?? 0, a: { type: 'upgradeElite', id: 'champion' } });
    for (const l of s.leaders) {
      opts.push({ pri: 2, cost: leaderUpgradeCost(l).oro ?? 0, a: { type: 'upgradeLeader', leaderId: l.id } });
      for (const k of ['estrategia', 'resistencia', 'carisma'] as const) opts.push({ pri: 4, cost: leaderStatCost(l, k).oro ?? 0, a: { type: 'trainLeaderStat', leaderId: l.id, stat: k } });
    }
    for (const c of s.creatures.filter((x) => x.status === 'assigned')) {
      for (const k of ['hp', 'atk', 'def', 'spd'] as const) opts.push({ pri: 5, cost: statTrainCost(c, k).oro ?? 0, a: { type: 'trainStat', creatureId: c.id, stat: k } });
      if (strategic && c.moves.length < 3) {
        const t = CREATURE_TYPES.find((x) => !c.moves.includes(x))!;
        opts.push({ pri: 6, cost: learnMoveCost(c).oro ?? 0, a: { type: 'learnMove', creatureId: c.id, moveType: t } });
      }
    }
    opts.sort((x, y) => x.pri - y.pri || x.cost - y.cost);
    let did = false;
    for (const o of opts) { const n = gameReducer(s, o.a); if (n !== s) { s = n; did = true; break; } }
    if (!did) break;
  }
  if (strategic) {
    for (const l of s.leaders) for (const c of s.creatures.filter((x) => x.status === 'available')) s = gameReducer(s, { type: 'assign', creatureId: c.id, leaderId: l.id });
    const free = s.creatures.filter((c) => c.status === 'available');
    for (let seg = 1; seg <= 12 && free.length; seg++) {
      if (s.creatures.some((c) => c.status === 'guarding' && c.guardSegment === seg)) continue;
      s = gameReducer(s, { type: 'placeGuard', creatureId: free.shift()!.id, segment: seg });
    }
  }
  return s;
}
const upgrader: Bot = (s) => spendCheapest(s, false);
const strategist: Bot = (s) => spendCheapest(s, true);

function run(name: string, bot: Bot, seeds = 5, ticks = 7200) {
  const firstClearMin: number[] = [], allClears: number[] = [], clearCounts: number[] = [], gives: number[] = [], gems: number[] = [];
  const timeline: number[][] = [];
  const premium: number[] = [], opened: number[] = [];
  for (let k = 0; k < seeds; k++) {
    const rng = mulberry(2000 + k);
    let s = createInitialState(rng);
    s.introDone = true;
    let last = 0;
    const times: number[] = [];
    let earned = 0, got = 0;
    for (let t = 0; t < ticks; t++) {
      const g0 = s.resources.oro, p0 = s.resources.gemas;
      runTick(s, rng);
      if (s.resources.oro > g0) earned += s.resources.oro - g0;
      got += Math.max(0, s.resources.gemas - p0);
      if (s.totals.leagueBreaches > last) { last = s.totals.leagueBreaches; times.push((s.pendingReward!.ticks * 2) / 60); s.pendingReward = null; }
      if (t % 30 === 0) s = bot(s);
    }
    if (times.length) firstClearMin.push(times[0]);
    allClears.push(...times);
    clearCounts.push(times.length);
    gives.push(s.totals.challengersDefeated);
    gems.push(earned);
    premium.push(got);
    opened.push(s.unlocks.length);
    timeline.push(times);
  }
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
  const f = (n: number) => (isNaN(n) ? '-' : n.toFixed(1));
  const nth = (i: number) => f(avg(timeline.filter((t) => t[i] !== undefined).map((t) => t[i])));
  console.log(`${name.padEnd(10)} superada=${f(avg(clearCounts))}x/4h  1ª=${f(avg(firstClearMin))}min  media=${f(avg(allClears))}min  [2ª=${nth(1)} 3ª=${nth(2)} 5ª=${nth(4)} 8ª=${nth(7)}]  abandonos=${f(avg(gives))}  oro=${Math.round(avg(gems))}  gemas=${Math.round(avg(premium))}  abiertas=${Math.round(avg(opened))}`);
}
run('pasivo', passive);
run('mejorador', upgrader);
run('estratega', strategist);
