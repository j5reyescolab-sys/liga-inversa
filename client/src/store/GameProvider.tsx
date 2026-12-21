import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Dispatch, ReactNode } from 'react';
import { createInitialState } from '../data/seed';
import { MAX_OFFLINE_TICKS, TICK_MS } from '../domain/constants';
import type { GameAction, GameState } from '../domain/types';
import { gameReducer } from '../engine/reducer';
import { pushLog } from '../engine/log';
import { runTicks } from '../engine/simulation';
import { localStorageRepository as repo } from '../persistence/repository';

interface GameContextValue {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  speed: number;
  setSpeed: (n: number) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function init(): GameState {
  const saved = repo.load();
  if (!saved) return createInitialState();
  if (!saved.introDone) return saved;
  const missed = Math.min(MAX_OFFLINE_TICKS, Math.floor((Date.now() - saved.lastSavedAt) / TICK_MS));
  if (missed > 5) {
    const s = structuredClone(saved);
    runTicks(s, missed, Math.random);
    pushLog(s, 'sistema', `Bienvenido de nuevo: la Liga siguió funcionando ${missed} ciclos en tu ausencia.`);
    return s;
  }
  return saved;
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, init);
  const [speed, setSpeed] = useState(1);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Si la velocidad elegida no está desbloqueada (p. ej. partida nueva), vuelve a x1.
  useEffect(() => {
    if (speed > state.speedLevel) setSpeed(1);
  }, [speed, state.speedLevel]);

  // Reloj del juego (0 = pausa).
  useEffect(() => {
    if (speed === 0 || !state.introDone) return;
    const id = setInterval(() => dispatch({ type: 'tick', count: 1 }), TICK_MS / speed);
    return () => clearInterval(id);
  }, [speed, state.introDone]);

  // Guardado automático.
  useEffect(() => {
    repo.save(state);
  }, [state]);
  useEffect(() => {
    const save = () => repo.save(stateRef.current);
    window.addEventListener('beforeunload', save);
    return () => window.removeEventListener('beforeunload', save);
  }, []);

  const value = useMemo(() => ({ state, dispatch, speed, setSpeed }), [state, speed]);
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame debe usarse dentro de <GameProvider>');
  return ctx;
}
