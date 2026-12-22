// Comprobaciones de las reglas del juego: `npx tsx tools/verify.ts`
import { CATALOG } from '../src/data/catalog';
import { createInitialState } from '../src/data/seed';
import { ZONES, speciesInZone, zoneOf } from '../src/data/zones';
import { dexState, zoneOpen } from '../src/domain/dex';
import { fortDefenses } from '../src/domain/forts';
import { gymOpen } from '../src/domain/gyms';
import { gameReducer } from '../src/engine/reducer';
import { runTick } from '../src/engine/simulation';
import { migrate } from '../src/persistence/migrate';
import type { GameAction, GameState } from '../src/domain/types';

let failed = 0;
const check = (name: string, ok: boolean) => { if (!ok) failed++; console.log(ok ? 'OK ' : 'MAL', name); };
const act = (s: GameState, ...a: GameAction[]) => a.reduce(gameReducer, s);
let seed = 7;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
Math.random = rng;

let s = createInitialState(rng);
s.introDone = true;
check('151 Kurimons en la Kuridex', CATALOG.length === 151);
check('cada Kurimon tiene zona y 6 estadísticas', CATALOG.every((e) => zoneOf(e.no) && Object.values(e.stats).length === 6));
check('las 9 zonas suman 151', ZONES.reduce((a, z) => a + speciesInZone(z.id).length, 0) === 151);
check('lo evolucionado no sale en las dos primeras zonas', CATALOG.filter((e) => e.stage > 0).every((e) => zoneOf(e.no).tier >= 3));
check('al empezar solo está abierta la primera zona', ZONES.filter((z) => zoneOpen(s, z)).length === 1);
check('al empezar solo se gestiona el Gimnasio 1', gymOpen(s, 1) && !gymOpen(s, 2));

s.resources.oro = 100000;
s.resources.gemas = 50;
check('no se puede explorar una zona cerrada', act(s, { type: 'explore', zoneId: 'volcan' }) === s);
check('no se puede abrir nada en un gimnasio cerrado', act(s, { type: 'unlock', key: 'gym-4:nivel' }) === s);
const uncaught = CATALOG.find((e) => !s.dex.captured.includes(e.no))!;
check('no se puede sacar unidad de algo sin capturar', act(s, { type: 'buyCreature', catalogId: uncaught.id }) === s);

// Explorar y capturar.
let captured: number | null = null;
for (let i = 0; i < 20 && captured === null; i++) {
  s = act(s, { type: 'explore', zoneId: 'pradera' }, { type: 'tick', count: 5 });
  const no = s.encounter!.no;
  if (i === 0) check('explorar produce un encuentro y lo marca descubierto', !!s.encounter && ['descubierto', 'capturado'].includes(dexState(s, no)));
  const isNew = !s.dex.captured.includes(no);
  while (s.encounter) s = act(s, { type: 'throwOrb' });
  if (isNew && s.dex.captured.includes(no)) captured = no;
}
check('se puede capturar una especie nueva', captured !== null);
const entry = CATALOG.find((e) => e.no === captured)!;
const count = () => s.creatures.filter((c) => c.kuri === captured).length;
const before = count();
s = act(s, { type: 'buyCreature', catalogId: entry.id });
check('tras capturarlo se consigue otra unidad', count() === before + 1);

// Entrenar y asignar.
const free = s.creatures.find((c) => c.status === 'available')!;
let t = act(s, { type: 'trainStat', creatureId: free.id, stat: 'sdf' });
check('se entrena una estadística concreta', t.creatures.find((c) => c.id === free.id)!.stats.sdf > free.stats.sdf);
for (let i = 0; i < 40; i++) t = act(t, { type: 'trainStat', creatureId: free.id, stat: 'sdf' });
check('el entrenamiento tiene tope', (t.creatures.find((c) => c.id === free.id)!.training?.sdf ?? 99) < 12);
const [l1] = s.leaders;
s = act(s, { type: 'unassign', creatureId: l1.creatureIds[0] }, { type: 'assign', creatureId: free.id, leaderId: l1.id });
check('se asigna un Kurimon al líder 1', s.leaders[0].creatureIds.includes(free.id));
check('una unidad no puede estar en dos líderes', act(s, { type: 'assign', creatureId: free.id, leaderId: s.leaders[1].id }) === s);

// Empezar: capturar, subir nivel y evolucionar sin haber ganado nada todavía.
let n = createInitialState(rng);
check('se empieza con oro y la Pradera es gratis', n.resources.oro === 300 && act(n, { type: 'explore', zoneId: 'pradera' }) !== n);
n.resources.oro = 100000;
const seedling = n.creatures.find((c) => c.name === 'Semillín')!;
for (let i = 0; i < 10; i++) n = act(n, { type: 'levelUp', creatureId: seedling.id });
const grown = n.creatures.find((c) => c.id === seedling.id)!;
check('subir de nivel cuesta oro y funciona', grown.level === seedling.level + 10 && n.resources.oro < 100000);
const evolvedOwn = act(n, { type: 'evolve', creatureId: seedling.id, speciesId: 'k002' }).creatures.find((c) => c.id === seedling.id)!;
check('un Kurimon tuyo evoluciona y mejora', evolvedOwn.name === 'Brotario' && evolvedOwn.stats.hp >= grown.stats.hp * 0.9);

// Fortificar.
s = act(s, { type: 'upgradeGym', gymId: 'gym-1' }, { type: 'upgradeGym', gymId: 'gym-1' }, { type: 'fortifyGym', gymId: 'gym-1' });
check('fortificar añade un combate', s.gyms[0].fortification === 1 && fortDefenses(s.gyms[0]).length === 1);
let fortFights = 0;
for (let i = 0; i < 600; i++) { runTick(s, rng); if (s.battles[0]?.place.includes('Centinela')) fortFights++; }
check('el aspirante libra ese combate antes del líder', fortFights > 0);

// Los aspirantes progresan y ganan.
const p = createInitialState(rng);
p.introDone = true;
let evolved = false;
for (let i = 0; i < 7200; i++) {
  runTick(p, rng);
  if (p.log.some((l) => l.text.includes('evoluciona'))) evolved = true;
}
check('los aspirantes pueden superar la Liga (sin contar el tutorial)', p.totals.leagueBreaches >= 2);
check('también pueden perder', p.totals.challengersDefeated > 0);
check('sus Kurimons evolucionan', evolved);

// Partida antigua.
const old: any = structuredClone(s);
delete old.dex; delete old.expedition; delete old.encounter; delete old.resources.oro;
old.resources.gemas = 900; old.gyms[3].fortification = 5;
for (const c of old.creatures) { delete c.stats.sat; delete c.stats.sdf; }
const m = migrate(old);
check('la partida antigua conserva Kurimons y niveles', m.creatures.length === s.creatures.length && m.gyms[0].level === s.gyms[0].level);
check('y queda completa (Kuridex, estadísticas, 3 fortificaciones como máximo)', m.dex.captured.length > 0 && m.creatures.every((c) => c.stats.sat > 0) && m.gyms[3].fortification === 3 && m.resources.oro! > 900);

console.log(failed ? `${failed} fallos` : 'Todo correcto');
process.exit(failed ? 1 : 0);
