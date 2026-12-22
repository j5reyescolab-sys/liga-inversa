// Compara una Liga sin mejorar con una al máximo: `npx tsx tools/extremes.ts`
import { createInitialState } from '../src/data/seed';
import { runTick } from '../src/engine/simulation';
import { gymMaxLevel, ELITE_MAX_LEVELS, CHAMPION_MAX_LEVEL, MAX_FORTIFICATION } from '../src/domain/constants';

for (const mode of ['sin mejorar', 'solo fortificada', 'al máximo']) {
  let clears = 0, gives = 0, mins = 0, gym1 = 0;
  for (let k = 0; k < 10; k++) {
    let a = 100 + k;
    const rng = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    const s = createInitialState(rng);
    s.introDone = true;
    if (mode !== 'sin mejorar') for (const g of s.gyms) g.fortification = MAX_FORTIFICATION;
    if (mode === 'al máximo') {
      for (const g of s.gyms) { g.level = gymMaxLevel(g.number); g.teamSize = 6; }
      s.elite.forEach((e, i) => (e.level = ELITE_MAX_LEVELS[i]));
      s.champion.level = CHAMPION_MAX_LEVEL;
      for (const l of s.leaders) { l.level = gymMaxLevel(Number(l.gymId.split('-')[1])); l.stats = { estrategia: 99, resistencia: 99, carisma: 99 }; }
    }
    for (let t = 0; t < 7200; t++) {
      runTick(s, rng);
      if (s.pendingReward) { mins += s.pendingReward.ticks / 30; s.pendingReward = null; }
    }
    clears += s.totals.leagueBreaches;
    gives += s.totals.challengersDefeated;
    gym1 += s.gyms[0].defensesWon;
  }
  console.log(mode.padEnd(17), { superadas: clears / 10, rendiciones: gives / 10, minutos: +(mins / clears).toFixed(1), defensasGym1: gym1 / 10 });
}
