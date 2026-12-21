import { CreatureArt, Portrait } from './art';
import { ChallengerTrack } from './ChallengerTrack';
import { LevelChip, ProgressBar, TypeBadges } from './ui';
import { STAGE_NAMES } from '../domain/constants';
import { challengerLevel, formatDuration, pendingGuard, typeAdvantage } from '../domain/formulas';
import { CATALOG } from '../data/catalog';
import { estimateWinChance } from '../engine/fighters';
import type { Challenger, ChallengerStatus, GameState } from '../domain/types';

const STATUS: Record<ChallengerStatus, { label: string; color: string; icon: string }> = {
  avanzando: { label: 'Avanzando', color: '#4ade80', icon: '🚶' },
  combatiendo: { label: 'Combatiendo', color: '#fb923c', icon: '⚔️' },
  recuperando: { label: 'Recuperándose', color: '#60a5fa', icon: '💤' },
  adaptando: { label: 'Adaptando equipo', color: '#c084fc', icon: '🧠' },
  cruzando: { label: 'Mini combate en el camino', color: '#facc15', icon: '🛤️' },
};

export function ChallengerCard({ c, s }: { c: Challenger; s: GameState }) {
  const st = STATUS[c.status];
  const adv = typeAdvantage(s, c);
  const guard = pendingGuard(s, c);
  const chance = guard ? null : estimateWinChance(s, c);
  return (
    <div className="card anim-fade p-4">
      <div className="flex gap-3">
        <Portrait look={c.look} color="#7c5cff" size={72} className="shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-extrabold text-white">{c.name}</h3>
          <div className="text-xs text-slate-400">{c.title} · Nivel <b className="text-white">{challengerLevel(c)}</b> · Dificultad <b className="text-white">{c.difficulty}</b>/10</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full px-2 py-0.5 font-bold" style={{ background: `${st.color}22`, color: st.color }}>{st.icon} {st.label}</span>
            <span className="text-slate-400">⏱ {formatDuration(c.ticksActive)}</span>
          </div>
        </div>
        <div className="text-right text-xs">
          <div className="text-slate-500">Etapa</div>
          <div className="font-extrabold text-white">{STAGE_NAMES[Math.min(c.stage, 12)]}</div>
          <div className="text-slate-500">{c.defeats} derrotas · {c.attempts} intentos</div>
        </div>
      </div>
      <div className="mt-3"><ChallengerTrack ch={c} /></div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {c.team.map((m, i) => (
          <div key={i} className="rounded-lg bg-black/25 p-2 text-center">
            <CreatureArt id={m.speciesId} type={m.type} name={m.name} size={44} className="mx-auto" />
            <div className="truncate text-xs font-bold text-white">{m.name}</div>
            <TypeBadges type={m.type} type2={m.type2} />
            <div className="mt-1"><LevelChip level={m.level} /></div>
          </div>
        ))}
      </div>
      <div className="mt-2 text-[11px] text-slate-500">
        Grupo de bichos: <b className="text-slate-300">{c.pool.length}</b> de {CATALOG.length} (elige su equipo solo entre estos) · tipos vs tu defensa{' '}
        <b style={{ color: adv > 1.15 ? '#4ade80' : adv < 0.9 ? '#f87171' : '#cbd5e1' }}>x{adv.toFixed(1)}</b>
      </div>
      <div className="mt-2">
        {chance === null ? (
          <div className="rounded-lg bg-black/25 px-3 py-1.5 text-xs text-slate-400">Tiene delante un mini combate de ruta contra {guard?.name}.</div>
        ) : (
          <ProgressBar value={chance} max={1} color={chance > 0.5 ? '#f87171' : '#4ade80'} height={6} label={<><span>Probabilidad de superar {STAGE_NAMES[Math.min(c.stage, 12)]}</span><b>{Math.round(chance * 100)}%</b></>} />
        )}
      </div>
    </div>
  );
}
