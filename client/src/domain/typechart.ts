import type { CreatureType } from './types';

type Row = Partial<Record<CreatureType, number>>;

/** Tabla de eficacia: TYPE_CHART[atacante][defensor]. Lo que no aparece vale 1. */
export const TYPE_CHART: Record<CreatureType, Row> = {
  normal: { roca: 0.5, acero: 0.5, fantasma: 0 },
  fuego: { fuego: 0.5, agua: 0.5, planta: 2, hielo: 2, bicho: 2, roca: 0.5, dragon: 0.5, acero: 2 },
  agua: { fuego: 2, agua: 0.5, planta: 0.5, tierra: 2, roca: 2, dragon: 0.5 },
  planta: { fuego: 0.5, agua: 2, planta: 0.5, veneno: 0.5, tierra: 2, volador: 0.5, bicho: 0.5, roca: 2, dragon: 0.5, acero: 0.5 },
  electrico: { agua: 2, planta: 0.5, electrico: 0.5, tierra: 0, volador: 2, dragon: 0.5 },
  hielo: { fuego: 0.5, agua: 0.5, planta: 2, hielo: 0.5, tierra: 2, volador: 2, dragon: 2, acero: 0.5 },
  lucha: { normal: 2, hielo: 2, veneno: 0.5, volador: 0.5, psiquico: 0.5, bicho: 0.5, roca: 2, fantasma: 0, siniestro: 2, acero: 2, hada: 0.5 },
  veneno: { planta: 2, veneno: 0.5, tierra: 0.5, roca: 0.5, fantasma: 0.5, acero: 0, hada: 2 },
  tierra: { fuego: 2, electrico: 2, planta: 0.5, veneno: 2, volador: 0, bicho: 0.5, roca: 2, acero: 2 },
  volador: { electrico: 0.5, planta: 2, lucha: 2, bicho: 2, roca: 0.5, acero: 0.5 },
  psiquico: { lucha: 2, veneno: 2, psiquico: 0.5, siniestro: 0, acero: 0.5 },
  bicho: { fuego: 0.5, planta: 2, lucha: 0.5, veneno: 0.5, volador: 0.5, psiquico: 2, fantasma: 0.5, siniestro: 2, acero: 0.5, hada: 0.5 },
  roca: { fuego: 2, hielo: 2, lucha: 0.5, tierra: 0.5, volador: 2, bicho: 2, acero: 0.5 },
  fantasma: { normal: 0, psiquico: 2, fantasma: 2, siniestro: 0.5 },
  dragon: { dragon: 2, acero: 0.5, hada: 0 },
  siniestro: { lucha: 0.5, psiquico: 2, fantasma: 2, siniestro: 0.5, hada: 0.5 },
  acero: { fuego: 0.5, agua: 0.5, electrico: 0.5, hielo: 2, roca: 2, acero: 0.5, hada: 2 },
  hada: { fuego: 0.5, lucha: 2, veneno: 0.5, dragon: 2, siniestro: 2, acero: 0.5 },
};

/** Los tipos de algo que tiene `type` y, a veces, `type2`. */
export const typesOf = (x: { type: CreatureType; type2?: CreatureType }): CreatureType[] => (x.type2 ? [x.type, x.type2] : [x.type]);

/** Uno o dos tipos (los de un bicho). */
export type Types = CreatureType | readonly CreatureType[];
export const asList = (t: Types): readonly CreatureType[] => (typeof t === 'string' ? [t] : t);

/** Daño máximo por tipos: aunque los dos tipos del rival sean débiles, nunca pasa de x2. */
export const MAX_TYPE_MULT = 2;

/** Eficacia de un ataque contra uno o dos tipos: se multiplican (x2, x1, x½, x¼ o x0), con tope en x2. */
export function typeMult(attack: CreatureType, defend: Types): number {
  return Math.min(MAX_TYPE_MULT, asList(defend).reduce((acc, d) => acc * (TYPE_CHART[attack][d] ?? 1), 1));
}

/** Un defensor del bando de la Liga: sus tipos y los tipos de sus ataques. */
export interface Defender {
  types: readonly CreatureType[];
  moves: CreatureType[];
}

/** Mejor golpe que puede dar un atacante de estos tipos contra la defensa `d`. */
const bestHit = (attackerTypes: readonly CreatureType[], d: readonly CreatureType[]) =>
  Math.max(...attackerTypes.map((t) => typeMult(t, d)));

/**
 * Cuánto le conviene a la Liga este duelo con un rival de tipos `t`:
 * el mejor defensor elegible, (mejor ataque suyo contra `t`) / (mejor golpe de `t` contra él).
 * >1 favorece a la Liga, <1 favorece al aspirante.
 */
export function ratioVs(t: Types, defenders: Defender[]): number {
  const tl = asList(t);
  let best = 0;
  for (const d of defenders) {
    const cover = Math.max(...d.moves.map((m) => typeMult(m, tl)));
    const resist = Math.max(0.25, bestHit(tl, d.types));
    best = Math.max(best, cover / resist);
  }
  return best;
}

export const matchupFactor = (team: Types[], defenders: Defender[]): number =>
  team.length === 0 ? 1 : team.reduce((s, t) => s + ratioVs(t, defenders), 0) / team.length;
