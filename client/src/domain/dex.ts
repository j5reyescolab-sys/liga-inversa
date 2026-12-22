// Progresión de la Kuridex: zonas abiertas, estados, encuentros y unidades repetidas.
import { CATALOG } from '../data/catalog';
import type { CatalogEntry } from '../data/catalog';
import { speciesInZone, zoneOf } from '../data/zones';
import type { Zone } from '../data/zones';
import { gymOpen, gymVisitorsNeeded, visitorsOf } from './gyms';
import { typeMult } from './typechart';
import type { Creature, GameState, Rarity } from './types';

/** La zona N se abre con el gimnasio N; el Santuario pide además la Liga completa y 3 derrotas. */
export const zoneOpen = (s: GameState, z: Zone): boolean =>
  z.tier <= 8 ? gymOpen(s, z.tier) : gymOpen(s, 8) && s.totals.leagueBreaches >= 3;
export const zoneRequirement = (z: Zone): string =>
  z.tier === 1 ? 'Abierta desde el principio'
    : z.tier <= 8 ? `Abre el Gimnasio ${z.tier} (${gymVisitorsNeeded(z.tier)} aspirantes atendidos)`
      : 'Abre los 8 gimnasios y que superen tu Liga 3 veces';
export const zoneProgress = (s: GameState, z: Zone): string =>
  z.tier <= 8 ? `${Math.min(visitorsOf(s), gymVisitorsNeeded(z.tier))}/${gymVisitorsNeeded(z.tier)}` : `${Math.min(3, s.totals.leagueBreaches)}/3`;

export type DexState = 'desconocido' | 'zona' | 'descubierto' | 'capturado';
export const dexState = (s: GameState, no: number): DexState =>
  s.dex.captured.includes(no) ? 'capturado' : s.dex.discovered.includes(no) ? 'descubierto' : zoneOpen(s, zoneOf(no)) ? 'zona' : 'desconocido';
export const DEX_META: Record<DexState, { label: string; color: string }> = {
  desconocido: { label: 'Desconocido', color: '#64748b' },
  zona: { label: 'Zona abierta', color: '#60a5fa' },
  descubierto: { label: 'Descubierto', color: '#fbbf24' },
  capturado: { label: 'Capturado', color: '#4ade80' },
};

/** Peso de aparición y probabilidad base de captura por rareza. */
export const APPEAR: Record<Rarity, number> = { comun: 60, rara: 28, epica: 10, legendaria: 2 };
export const CATCH: Record<Rarity, number> = { comun: 0.6, rara: 0.4, epica: 0.22, legendaria: 0.1 };
export const ENCOUNTER_TURNS = 3;
export const MAX_BAIT = 2;
export const baitCost = (z: Zone): number => Math.round(z.cost / 2);
/** Probabilidad de aparición de cada especie de la zona (0-1). */
export function appearance(z: Zone): { e: CatalogEntry; p: number }[] {
  const list = speciesInZone(z.id);
  const total = list.reduce((a, e) => a + APPEAR[e.rarity], 0);
  return list.map((e) => ({ e, p: APPEAR[e.rarity] / total }));
}
export function pickEncounter(z: Zone, rng: () => number): CatalogEntry {
  let r = rng();
  const list = appearance(z);
  for (const x of list) if ((r -= x.p) <= 0) return x.e;
  return list[list.length - 1].e;
}

/** Tu acompañante ayuda según su nivel y lo bien que le van los tipos. */
export function companionBonus(c: Creature | undefined, z: Zone, wild: CatalogEntry): number {
  if (!c) return 0;
  const eff = Math.max(...c.moves.map((m) => typeMult(m, wild.type2 ? [wild.type, wild.type2] : [wild.type])));
  const level = Math.min(1, c.level / z.level);
  return 0.12 * level + (eff > 1 ? 0.15 : eff < 1 ? -0.08 : 0);
}
export const catchChance = (s: GameState): number => {
  const enc = s.encounter;
  if (!enc) return 0;
  const wild = CATALOG.find((e) => e.no === enc.no) as CatalogEntry;
  const c = s.creatures.find((x) => x.id === enc.companionId);
  return Math.max(0.03, Math.min(0.95, CATCH[wild.rarity] + enc.bait * 0.15 + companionBonus(c, zoneOf(wild.no), wild)));
};

/** Otra unidad de algo ya capturado: cada una sale más cara que la anterior. */
export const copyPrice = (s: GameState, e: CatalogEntry): number =>
  Math.round(e.price * (1 + 0.75 * s.creatures.filter((c) => c.kuri === e.no).length));
