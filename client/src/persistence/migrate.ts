// Convierte partidas guardadas a la forma actual sin perder progreso.
import { kurimonByName, speciesStats } from '../data/catalog';
import type { GameState } from '../domain/types';

export function migrate(s: GameState): GameState {
  // Partidas anteriores al oro: las gemas de antes pasan a ser oro, y recibes
  // una gema por cada vez que te superaron (máx. 10) para abrir lo que quieras.
  if (s.resources.oro === undefined) {
    s.resources.oro = s.resources.gemas;
    s.resources.gemas = Math.min(10, s.totals.leagueBreaches);
    s.pendingReward = null;
  }
  s.unlocks ??= [];
  // Antes de la mejora "Más aspirantes": conservan los que ya tenían a la vez.
  s.aspirantSlots ??= Math.min(3, 1 + Math.floor(s.totals.leagueBreaches / 4));
  // Ataque y defensa especiales: crecen en la misma proporción que ataque y defensa.
  for (const c of s.creatures) {
    if (c.stats.sat !== undefined) continue;
    const base = speciesStats(c.name, c.type, c.rarity);
    c.stats.sat = Math.round(base.sat * (c.stats.atk / base.atk));
    c.stats.sdf = Math.round(base.sdf * (c.stats.def / base.def));
  }
  // Kuridex: todo lo que ya tienes cuenta como capturado.
  if (!s.dex) {
    const own = [...new Set(s.creatures.map((c) => c.kuri ?? kurimonByName(c.name)?.no).filter((n): n is number => !!n))];
    s.dex = { discovered: [...own], captured: own };
  }
  s.expedition ??= null;
  s.encounter ??= null;
  // El Gimnasio 1 se gestiona sin gemas.
  for (const k of ['gym-1:nivel', 'gym-1:kurimons', 'gym-1:ataques']) if (!s.unlocks.includes(k)) s.unlocks.push(k);
  // Fortificar pasó de 5 niveles de porcentaje a 3 combates extra: se devuelve el oro sobrante.
  for (const g of s.gyms) {
    for (; g.fortification > 3; g.fortification--) s.resources.oro += 150 * g.fortification;
  }
  // Los informes de combate antiguos (por turnos) no se pueden reproducir.
  s.battles = (s.battles ?? []).filter((b) => Array.isArray(b.log));
  return s;
}
