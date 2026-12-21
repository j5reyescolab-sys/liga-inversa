import type { GameState, LogKind } from '../domain/types';

const MAX_LOG = 40;

export function pushLog(s: GameState, kind: LogKind, text: string): void {
  s.logCounter += 1;
  s.log.unshift({ id: `log-${s.logCounter}`, ts: Date.now(), kind, text });
  if (s.log.length > MAX_LOG) s.log.length = MAX_LOG;
}
