import { TYPE_META } from '../domain/constants';
import type { BattleEvent, BattleReport, TeamLine } from '../domain/battle';

const effText = (e: number) => (e === 0 ? 'no afecta' : e >= 2 ? 'súper eficaz' : e < 1 ? 'poco eficaz' : '');

function Team({ title, team, win }: { title: string; team: TeamLine[]; win: boolean }) {
  return (
    <div className="flex-1">
      <div className="mb-1 text-[11px] font-bold uppercase tracking-wide" style={{ color: win ? '#4ade80' : '#94a3b8' }}>{win ? '🏆 ' : ''}{title}</div>
      <div className="space-y-0.5">
        {team.map((m, i) => (
          <div key={`${m.name}${i}`} className="flex items-center gap-1 text-xs text-slate-200">
            <span title={[m.type, m.type2].filter(Boolean).map((t) => TYPE_META[t!].label).join(' / ')}>{TYPE_META[m.type].icon}{m.type2 ? TYPE_META[m.type2].icon : ''}</span>
            <span className="truncate">{m.name}</span>
            <span className="ml-auto text-slate-500">Nv. {m.level}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Line({ e }: { e: BattleEvent }) {
  const t = effText(e.eff);
  return (
    <div className={`text-[11px] ${e.side === 'asp' ? 'text-orange-200' : 'text-sky-200'}`}>
      {TYPE_META[e.moveType].icon} <b>{e.actor}</b> → {e.target} <span className="text-slate-400">−{e.dmg}</span>
      {t && <span className="ml-1 text-slate-400">({t})</span>}
      {e.ko && <b className="ml-1 text-red-300">¡KO!</b>}
    </div>
  );
}

/** Informe de un combate automático: equipos, quién ganó y las primeras jugadas. */
export function BattleReportView({ r, open = false }: { r: BattleReport; open?: boolean }) {
  const aspWin = r.winner === 'asp';
  return (
    <details open={open} className="card p-3">
      <summary className="cursor-pointer list-none text-sm">
        <span className="font-bold text-white">{r.place}</span>
        <span className="text-slate-400"> · {r.challenger} · {r.rounds} asaltos · </span>
        <b style={{ color: aspWin ? '#f87171' : '#4ade80' }}>{aspWin ? 'ganó el aspirante' : 'resistió la Liga'}</b>
      </summary>
      <div className="mt-3 flex gap-4">
        <Team title="Aspirante" team={r.asp} win={aspWin} />
        <Team title="Liga" team={r.lg} win={!aspWin} />
      </div>
      <div className="mt-2 text-[11px] text-slate-500">Quedaron en pie: aspirante {r.left.asp} · Liga {r.left.lg}</div>
      <div className="mt-2 max-h-44 space-y-0.5 overflow-y-auto rounded-lg bg-black/25 p-2">
        {r.events.slice(0, 40).map((e, i) => <Line key={i} e={e} />)}
        {r.events.length >= 40 && <div className="text-[10px] text-slate-600">… (se muestran las primeras jugadas)</div>}
      </div>
    </details>
  );
}
