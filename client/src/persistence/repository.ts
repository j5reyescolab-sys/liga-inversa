import { SAVE_KEY, SAVE_VERSION } from '../domain/constants';
import type { GameState } from '../domain/types';

/**
 * Contrato de persistencia. Hoy: localStorage. Mañana: una implementación que hable
 * con la API REST (PostgreSQL) sin tocar el resto del juego.
 */
export interface GameRepository {
  load(): GameState | null;
  save(state: GameState): void;
  clear(): void;
}

export const localStorageRepository: GameRepository = {
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as GameState;
      if (parsed.version !== SAVE_VERSION) return null;
      // Los informes de combate antiguos (por turnos) no se pueden reproducir.
      parsed.battles = (parsed.battles ?? []).filter((b) => Array.isArray(b.log));
      // Partidas anteriores a la mejora: conservan los aspirantes simultáneos que ya tenían.
      parsed.aspirantSlots ??= Math.min(3, 1 + Math.floor(parsed.totals.leagueBreaches / 4));
      // Partidas anteriores al oro: las gemas de antes pasan a ser oro, y recibes
      // una gema por cada vez que te superaron (máx. 10) para abrir lo que quieras.
      if (parsed.resources.oro === undefined) {
        parsed.resources.oro = parsed.resources.gemas;
        parsed.resources.gemas = Math.min(10, parsed.totals.leagueBreaches);
        parsed.pendingReward = null;
      }
      parsed.unlocks ??= [];
      return parsed;
    } catch {
      return null;
    }
  },
  save(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, lastSavedAt: Date.now() }));
    } catch {
      /* cuota llena o modo privado: se ignora */
    }
  },
  clear() {
    localStorage.removeItem(SAVE_KEY);
  },
};
