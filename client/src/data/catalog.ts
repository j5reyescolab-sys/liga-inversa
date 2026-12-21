import type { Creature, CreatureType, Rarity, Stats } from '../domain/types';

/** Bichos que se pueden comprar con gemas. Cada compra crea un ejemplar nuevo. */
export interface CatalogEntry {
  id: string;
  name: string;
  type: CreatureType;
  rarity: Rarity;
  stats: Stats;
  price: number;
}

export const PRICE: Record<Rarity, number> = { comun: 120, rara: 350, epica: 800, legendaria: 1800 };

const BASE: Record<Rarity, Stats> = {
  comun: { hp: 56, atk: 40, def: 40, spd: 38 },
  rara: { hp: 68, atk: 50, def: 48, spd: 44 },
  epica: { hp: 70, atk: 60, def: 48, spd: 54 },
  legendaria: { hp: 80, atk: 72, def: 54, spd: 52 },
};

const FLAVOR: Record<CreatureType, Partial<Stats>> = {
  fuego: { atk: 6 }, agua: { hp: 6 }, planta: { def: 4 }, electrico: { spd: 8 }, roca: { def: 10, spd: -8 },
  fantasma: { atk: 4, spd: 4 }, hielo: { def: 4 }, volador: { spd: 10 }, tierra: { hp: 6, def: 4 }, normal: { hp: 4 },
  psiquico: { atk: 6 }, lucha: { atk: 8 }, hada: { def: 4, spd: 4 }, dragon: { atk: 6, hp: 4 }, bicho: { spd: 6 },
  veneno: { atk: 4 }, siniestro: { atk: 6 }, acero: { def: 10, spd: -6 }, 
};

const C: Rarity = 'comun', R: Rarity = 'rara', E: Rarity = 'epica', L: Rarity = 'legendaria';

const SPECIES: Record<CreatureType, [string, Rarity][]> = {
  normal: [['Pelusón', C], ['Rolón', R], ['Gregal', E]],
  fuego: [['Ascuar', C], ['Cenizor', R], ['Pirelio', L]],
  agua: [['Marejín', C], ['Perlaq', R], ['Abisalo', E]],
  planta: [['Hojarín', C], ['Musgol', R], ['Espinela', E]],
  electrico: [['Chispín', C], ['Voltaxo', R], ['Relampo', E]],
  hielo: [['Escarcha', C], ['Glaciol', R], ['Nevisco', E]],
  lucha: [['Golpín', C], ['Puñarro', R], ['Dojarro', E]],
  veneno: [['Toxín', C], ['Ponzoñal', R], ['Culebro', E]],
  tierra: [['Barrón', C], ['Cavarro', R], ['Terrón', E]],
  volador: [['Brisel', C], ['Cúmulo', R], ['Ventarro', E]],
  psiquico: [['Onírico', C], ['Mentalix', R], ['Telepo', E]],
  bicho: [['Zumbélula', C], ['Larvín', R], ['Escarabo', E]],
  roca: [['Pedregón', C], ['Gravilo', R], ['Cuarzol', E]],
  fantasma: [['Umbrelo', C], ['Noctáfago', R], ['Velaris', L]],
  dragon: [['Escamín', C], ['Aliscar', R], ['Dracuno', L]],
  siniestro: [['Sigilo', C], ['Cuervín', R], ['Tinieblo', E]],
  acero: [['Remachín', C], ['Ferrumbo', R], ['Blindor', E]],
  hada: [['Duendín', C], ['Lumina', R], ['Brilluela', E]],
};

export const CATALOG: CatalogEntry[] = (Object.keys(SPECIES) as CreatureType[]).flatMap((type) =>
  SPECIES[type].map(([name, rarity]) => {
    const stats = { ...BASE[rarity] };
    for (const [k, v] of Object.entries(FLAVOR[type])) stats[k as keyof Stats] += v as number;
    return { id: `${type}-${name}`, name, type, rarity, stats, price: PRICE[rarity] };
  }),
);

export function newCreatureFrom(entry: CatalogEntry, id: string): Creature {
  return {
    id,
    name: entry.name,
    type: entry.type,
    rarity: entry.rarity,
    level: 5,
    xp: 0,
    stats: { ...entry.stats },
    status: 'available',
    leaderId: null,
    trainingTicksLeft: 0,
    moves: [entry.type],
    guardSegment: null,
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
