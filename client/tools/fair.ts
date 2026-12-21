// Comprueba si un combate a igualdad de nivel está parejo: `npx tsx tools/fair.ts`
import { CATALOG } from '../src/data/catalog';
import { runBattle } from '../src/domain/battle';
import type { BattleRules, Fighter } from '../src/domain/battle';
import { CREATURE_TYPES } from '../src/domain/constants';
import { typesOf } from '../src/domain/typechart';

const rules: BattleRules = { aspChoose: 0.7, lgChoose: 0.7, lgResist: 0, lgSpecialty: { type: null, bonus: 0 } };
const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
function mk(level: number, coverage: boolean): Fighter {
  const e = rnd(CATALOG);
  const st = e.stats;
  const k = ((10 + 1.6 * level) * 4) / (st.hp + st.atk + st.def + st.spd);
  const hp = Math.round(2.5 * st.hp * k + 2 * level);
  const moves = coverage ? [...typesOf(e), rnd(CREATURE_TYPES)] : typesOf(e);
  return { name: e.name, types: typesOf(e), moves, level, hp, maxHp: hp, atk: st.atk * k, def: st.def * k, spd: st.spd * k };
}
function rate(na: number, nl: number, la: number, ll: number, coverage: boolean, N = 4000) {
  let w = 0;
  for (let i = 0; i < N; i++) if (runBattle(Array.from({ length: na }, () => mk(la, coverage)), Array.from({ length: nl }, () => mk(ll, false)), rules, Math.random).winner === 'asp') w++;
  return `${Math.round((100 * w) / N)}%`;
}
console.log('gana el aspirante | mismo nivel 64, sin ataque extra');
console.log('  2 vs 2:', rate(2, 2, 64, 64, false), ' 3 vs 3:', rate(3, 3, 64, 64, false));
console.log('con el ataque extra del aspirante (como ahora)');
console.log('  3 vs 3:', rate(3, 3, 64, 64, true));
console.log('con más Kurimons que la Liga (como ahora)');
console.log('  3 vs 2:', rate(3, 2, 64, 64, true), ' 4 vs 2:', rate(4, 2, 64, 64, true), ' 5 vs 2:', rate(5, 2, 64, 64, true));
console.log('por diferencia de nivel (1 contra 1, sin extra)');
console.log('  64 vs 70:', rate(1, 1, 64, 70, false), ' 74 vs 56:', rate(1, 1, 74, 56, false));
