// Cómo mejoras tus propios Kurimons: subir nivel con oro y evolucionar.
import { CATALOG, speciesStats } from '../data/catalog';
import type { CatalogEntry } from '../data/catalog';
import type { Creature } from './types';

export const MAX_CREATURE_LEVEL = 60;
/** Barato al principio, caro después. */
export const levelUpCost = (level: number): number => 15 + Math.round((level * level) / 2);
/** Nivel para pasar a la segunda y a la tercera forma. */
const EVOLVE_LEVEL = [0, 12, 24, 36];
export const EVOLVE_COST = [0, 150, 500, 900];

export interface Evolution {
  to: CatalogEntry;
  level: number;
  cost: number;
}

/** Formas a las que puede pasar (varias si su familia se ramifica). */
export function evolutionsOf(c: Creature): Evolution[] {
  const e = CATALOG.find((x) => x.name === c.name);
  if (!e) return [];
  return e.family
    .map((no) => CATALOG.find((x) => x.no === no)!)
    .filter((x) => x.stage === e.stage + 1)
    .map((to) => ({ to, level: EVOLVE_LEVEL[to.stage], cost: EVOLVE_COST[to.stage] }));
}

/** Cambia de especie conservando lo crecido y lo entrenado (en proporción). */
export function applyEvolution(c: Creature, to: CatalogEntry): void {
  const old = speciesStats(c.name, c.type, c.rarity);
  for (const k of Object.keys(c.stats) as (keyof Creature['stats'])[]) c.stats[k] = Math.round(to.stats[k] * Math.max(1, c.stats[k] / old[k]));
  const taught = c.moves.slice(1).filter((m) => m !== to.type);
  Object.assign(c, { name: to.name, type: to.type, type2: to.type2, rarity: to.rarity, kuri: to.no, moves: [to.type, ...taught] });
}
