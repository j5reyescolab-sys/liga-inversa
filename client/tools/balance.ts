// Banco de pruebas de equilibrio: `npx tsx tools/balance.ts`
import { createInitialState } from '../src/data/seed';
import { runTick } from '../src/engine/simulation';
import { gameReducer } from '../src/engine/reducer';
import { gymUpgradeCost, gymFortifyCost, leaderUpgradeCost, canAfford, typeAdvantage } from '../src/domain/formulas';
import type { GameState } from '../src/domain/types';

const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

type Bot = (s: GameState) => GameState;
const passive: Bot = (s) => s;
const upgrader: Bot = (s) => {
  for (let i = 0; i < 6; i++) {
    const opts: { cost: number; a: any }[] = [];
    for (const g of s.gyms) {
      opts.push({ cost: gymUpgradeCost(g).oro ?? 0, a: { type: 'upgradeGym', gymId: g.id } });
      opts.push({ cost: gymFortifyCost(g).oro ?? 0, a: { type: 'fortifyGym', gymId: g.id } });
    }
    for (const l of s.leaders) opts.push({ cost: leaderUpgradeCost(l).oro ?? 0, a: { type: 'upgradeLeader', leaderId: l.id } });
    opts.sort((x, y) => x.cost - y.cost);
    let did = false;
    for (const o of opts) { const n = gameReducer(s, o.a); if (n !== s) { s = n; did = true; break; } }
    if (!did) break;
  }
  return s;
};
const strategist: Bot = (s) => {
  s = upgrader(s);
  // guardianes con la mejor ventaja de tipos en los tramos libres
  const free = s.creatures.filter((c) => c.status === 'available');
  for (let seg = 1; seg <= 12 && free.length; seg++) {
    if (s.creatures.some((c) => c.status === 'guarding' && c.guardSegment === seg)) continue;
    const c = free.shift()!;
    s = gameReducer(s, { type: 'placeGuard', creatureId: c.id, segment: seg });
  }
  // ampliar equipos
  for (const g of s.gyms) s = gameReducer(s, { type: 'expandGymTeam', gymId: g.id });
  for (const c of s.creatures) if (c.status === 'available') s = gameReducer(s, { type: 'trainCreature', creatureId: c.id });
  // rellenar huecos
  for (const l of s.leaders) for (const c of s.creatures.filter((x) => x.status === 'available')) s = gameReducer(s, { type: 'assign', creatureId: c.id, leaderId: l.id });
  return s;
};

function run(name: string, bot: Bot, seeds = 6, ticks = 3600) {
  let br = 0, def = 0, sum = 0, fast: number[] = [], honor = 0;
  for (let k = 0; k < seeds; k++) {
    const rng = mulberry(1000 + k);
    let s = createInitialState(rng);
    for (let t = 0; t < ticks; t++) {
      runTick(s, rng);
      if (t % 30 === 0) s = bot(s);
    }
    br += s.totals.leagueBreaches; def += s.totals.defensesWon; sum += s.totals.clearTicksTotal; honor += s.resources.honor;
    if (s.totals.fastestClear !== null) fast.push(s.totals.fastestClear);
  }
  const avgClear = br ? sum / br : NaN;
  console.log(`${name.padEnd(11)} brechas/2h=${(br / seeds).toFixed(1)}  defensas=${Math.round(def / seeds)}  media_superar=${isNaN(avgClear) ? '-' : Math.round(avgClear * 2 / 60) + ' min'}  mejor=${fast.length ? Math.round(Math.min(...fast) * 2 / 60) + ' min' : '-'}  honor=${Math.round(honor / seeds)}`);
}
run('pasivo', passive);
run('mejorador', upgrader);
run('estratega', strategist);
void typeAdvantage;
