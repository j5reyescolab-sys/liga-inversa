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

export const typeMult = (attack: CreatureType, defend: CreatureType): number =>
  TYPE_CHART[attack][defend] ?? 1;

/** Un defensor del bando de la Liga: su tipo y los tipos de sus ataques. */
export interface Defender {
  type: CreatureType;
  moves: CreatureType[];
}

/**
 * Cuánto le conviene a la Liga este duelo con una criatura rival de tipo `t`:
 * el mejor defensor elegible, (mejor ataque suyo contra `t`) / (golpe de `t` contra él).
 * >1 favorece a la Liga, <1 favorece al aspirante.
 */
export function ratioVs(t: CreatureType, defenders: Defender[]): number {
  let best = 0;
  for (const d of defenders) {
    const cover = Math.max(...d.moves.map((m) => typeMult(m, t)));
    const resist = Math.max(0.25, typeMult(t, d.type));
    best = Math.max(best, cover / resist);
  }
  return best;
}

export const matchupFactor = (team: CreatureType[], defenders: Defender[]): number =>
  team.length === 0 ? 1 : team.reduce((s, t) => s + ratioVs(t, defenders), 0) / team.length;

/** Los tipos que mejor le ganan a esta defensa, de mejor a peor (menor ratio). */
export function rankCounters(types: CreatureType[], defenders: Defender[]): CreatureType[] {
  return [...types].sort((a, b) => ratioVs(a, defenders) - ratioVs(b, defenders));
}
