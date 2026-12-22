// Desbloqueo progresivo de los gimnasios según los aspirantes que ha atendido tu Liga.
import type { GameState } from './types';

/** Aspirantes atendidos (te superen o se rindan) para abrir cada gimnasio. */
const VISITORS = [0, 1, 3, 6, 10, 15, 21, 28];
export const gymVisitorsNeeded = (n: number): number => VISITORS[n - 1];
export const visitorsOf = (s: GameState): number => s.totals.leagueBreaches + s.totals.challengersDefeated;
/** Abierto para gestionar. Lo que ya habías mejorado antes sigue abierto. */
export const gymOpen = (s: GameState, n: number): boolean =>
  visitorsOf(s) >= VISITORS[n - 1] || s.unlocks.some((k) => k.startsWith(`gym-${n}:`) && n > 1);
export const gymIdOpen = (s: GameState, gymId: string): boolean => gymOpen(s, Number(gymId.split('-')[1]));
