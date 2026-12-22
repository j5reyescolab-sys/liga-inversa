import type { Creature, CreatureType, Rarity, Stats } from '../domain/types';
import { BRANCHED, CHAINS, KURIDEX } from './kuridex';

/** Las 151 especies (datos base). Cada compra crea un ejemplar nuevo. */
export interface CatalogEntry {
  id: string;
  /** Número en la Kuridex (001-100). */
  no: number;
  /** Números de su familia evolutiva, de la forma básica a la final. */
  family: number[];
  /** Posición en su familia (0 = básica). */
  stage: number;
  name: string;
  type: CreatureType;
  type2?: CreatureType;
  rarity: Rarity;
  stats: Stats;
  price: number;
}

export const PRICE: Record<Rarity, number> = { comun: 120, rara: 350, epica: 800, legendaria: 1800 };

const BASE: Record<Rarity, Stats> = {
  comun: { hp: 56, atk: 40, def: 40, spd: 38, sat: 40, sdf: 40 },
  rara: { hp: 68, atk: 50, def: 48, spd: 44, sat: 50, sdf: 48 },
  epica: { hp: 70, atk: 60, def: 48, spd: 54, sat: 58, sdf: 48 },
  legendaria: { hp: 80, atk: 72, def: 54, spd: 52, sat: 70, sdf: 54 },
};

const FLAVOR: Record<CreatureType, Partial<Stats>> = {
  fuego: { sat: 8, atk: 2 }, agua: { hp: 6, sat: 4 }, planta: { def: 2, sdf: 4 }, electrico: { spd: 8, sat: 4 }, roca: { def: 10, spd: -8, sdf: -2 },
  fantasma: { sat: 6, spd: 4 }, hielo: { sat: 4, sdf: 4 }, volador: { spd: 10 }, tierra: { hp: 6, def: 4 }, normal: { hp: 4 },
  psiquico: { sat: 8, sdf: 4 }, lucha: { atk: 8, sat: -4 }, hada: { sdf: 6, spd: 4 }, dragon: { atk: 4, sat: 4, hp: 4 }, bicho: { spd: 6 },
  veneno: { atk: 4 }, siniestro: { atk: 6 }, acero: { def: 10, spd: -6 },
};

const familyOf = (no: number): number[] => CHAINS.find((c) => c.includes(no)) ?? [no];

/** Los 151 Kurimons de la Kuridex. Los evolucionados salen algo más fuertes que sus formas previas. */
export const CATALOG: CatalogEntry[] = KURIDEX.map((k) => {
  const family = familyOf(k.no);
  const stage = BRANCHED.includes(k.no) ? 1 : family.indexOf(k.no);
  const stats = { ...BASE[k.rarity] };
  for (const [key, v] of Object.entries(FLAVOR[k.type])) stats[key as keyof Stats] += v as number;
  if (k.type2) for (const [key, v] of Object.entries(FLAVOR[k.type2])) stats[key as keyof Stats] += Math.round((v as number) / 2);
  const mult = 1 + 0.06 * stage;
  const jitter = (key: number) => ((k.no * 7 + key * 13) % 7) - 3; // pequeña variación fija por criatura
  (Object.keys(stats) as (keyof Stats)[]).forEach((key, i) => (stats[key] = Math.round(stats[key] * mult) + jitter(i)));
  return { id: `k${String(k.no).padStart(3, '0')}`, no: k.no, name: k.name, type: k.type, type2: k.type2, rarity: k.rarity, stats, price: PRICE[k.rarity], family, stage };
});

export function newCreatureFrom(entry: CatalogEntry, id: string): Creature {
  return {
    id,
    name: entry.name,
    type: entry.type,
    type2: entry.type2,
    rarity: entry.rarity,
    level: 5,
    xp: 0,
    stats: { ...entry.stats },
    status: 'available',
    leaderId: null,
    trainingTicksLeft: 0,
    moves: [entry.type],
    guardSegment: null,
    kuri: entry.no,
  };
}

export const catalogById = (id: string): CatalogEntry | undefined => CATALOG.find((e) => e.id === id);

/** Estadísticas base de una especie: la del catálogo (por nombre) o una genérica de su rareza y tipo. */
export function speciesStats(name: string, type: CreatureType, rarity: Rarity): Stats {
  const found = CATALOG.find((e) => e.name === name && e.type === type);
  if (found) return found.stats;
  const stats = { ...BASE[rarity] };
  for (const [k, v] of Object.entries(FLAVOR[type])) stats[k as keyof Stats] += v as number;
  return stats;
}

export const kurimonByName = (name: string): CatalogEntry | undefined => CATALOG.find((e) => e.name === name);
