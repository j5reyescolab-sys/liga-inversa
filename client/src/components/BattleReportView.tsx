import { useWatchBattle } from './BattleViewer';
import type { BattleReport } from '../domain/battle';

/** Resumen de un combate con su botón para verlo. */
export function BattleReportView({ r }: { r: BattleReport }) {
  const watch = useWatchBattle();
  const aspWin = r.winner === 'asp';
  return (
    <div className="card flex items-center gap-3 p-3">
      <div className="min-w-0 flex-1 text-sm">
        <div className="truncate font-bold text-white">{r.place}</div>
        <div className="truncate text-xs text-slate-400">
          {r.challenger} · <b style={{ color: aspWin ? '#f87171' : '#4ade80' }}>{aspWin ? 'ganó el aspirante' : 'resistió la Liga'}</b>
        </div>
      </div>
      <button className="btn shrink-0 !py-1.5 text-xs" onClick={() => watch(r)}>▶ Ver combate</button>
    </div>
  );
}
