// Fortificaciones: combates extra, con su propio entrenador y sus Kurimons, antes de llegar al líder.
import { CATALOG } from '../data/catalog';
import type { CatalogEntry } from '../data/catalog';
import { typesOf } from './typechart';
import type { CreatureType, Gym } from './types';

export interface FortDefense {
  /** 1, 2 o 3. */
  index: number;
  name: string;
  level: number;
  team: CatalogEntry[];
}

const TRAINERS = ['Centinela', 'Vigilante', 'Guardián mayor'];
const START_LEVEL = [10, 12, 15, 17, 20, 22, 25, 27];

/** Nivel de gimnasio necesario para construir la fortificación n. */
export const fortRequiredLevel = (g: Gym, n: number): number => START_LEVEL[g.number - 1] + 2 * n;

/** Dos Kurimons del tipo del gimnasio; cuanto más adentro, más evolucionados y más nivel. */
export function fortDefense(g: Gym, index: number, type: CreatureType = g.type): FortDefense {
  const pool = CATALOG.filter((e) => typesOf(e).includes(type) && e.rarity !== 'legendaria').sort((a, b) => a.stage - b.stage || a.no - b.no);
  const from = Math.floor(((index - 1) / 3) * Math.max(0, pool.length - 2));
  const at = (i: number) => pool[(from + ((g.number + i) % Math.max(1, Math.ceil(pool.length / 3)))) % pool.length];
  const team = [at(0), at(1)];
  return { index, name: `${TRAINERS[index - 1]} ${index}`, level: Math.round(g.level * (0.68 + 0.07 * index)), team };
}

export const fortDefenses = (g: Gym): FortDefense[] => Array.from({ length: g.fortification }, (_, i) => fortDefense(g, i + 1));
