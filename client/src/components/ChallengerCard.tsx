import { Avatar } from './Avatar';
import { CreatureArt } from './art';
import { challengerAvatar } from './challengerLook';
import { ChallengerTrack } from './ChallengerTrack';
import { useWatchBattle } from './BattleViewer';
import { LevelChip, ProgressBar, TypeBadges } from './ui';
import { STAGE_NAMES } from '../domain/constants';
import { challengerLevel, formatDuration, pendingGuard, typeAdvantage } from '../domain/formulas';
import { CATALOG, catalogById } from '../data/catalog';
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
  const watch = useWatchBattle();
  // El último combate que ha jugado este aspirante.
  const last = s.battles.find((b) => b.challengerId === c.id);
  const adv = typeAdvantage(s, c);
  const guard = pendingGuard(s, c);
  const chance = guard ? null : estimateWinChance(s, c);
  return (
    <div className="card anim-fade p-4">
      <div className="flex gap-3">
        <Avatar cfg={challengerAvatar(c)} size={72} square className="shrink-0 rounded-2xl" />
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
      <button className="btn mt-3 w-full" disabled={!last} onClick={() => last && watch(last)}>
        {last ? `▶ Ver su último combate · ${last.place}` : 'Todavía no ha combatido'}
      </button>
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
      <details className="mt-2 rounded-lg bg-black/25 p-2">
        <summary className="cursor-pointer text-xs font-bold text-slate-200">🎒 Kurimons conseguidos: {c.pool.length} de {CATALOG.length}</summary>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {c.pool.map((id) => {
            const e = catalogById(id);
            return e ? (
              <div key={id} className="w-14 text-center" title={e.name}>
                <CreatureArt id={e.id} type={e.type} name={e.name} size={48} className="mx-auto" />
                <div className="truncate text-[9px] text-slate-400">{e.name}</div>
              </div>
            ) : null;
          })}
        </div>
      </details>
      <div className="mt-2 text-[11px] text-slate-500">
        En cada combate saca tantos como tengas tú (en los gimnasios, máximo 3) · tipos vs tu defensa{' '}
        <b style={{ color: adv > 1.15 ? '#4ade80' : adv < 0.9 ? '#f87171' : '#cbd5e1' }}>x{adv.toFixed(1)}</b>
      </div>
      <div className="mt-2">
        {chance === null ? (
          <div className="rounded-lg bg-black/25 px-3 py-1.5 text-xs text-slate-400">Tiene delante un mini combate de ruta contra {guard?.name}.</div>
        ) : (
          <ProgressBar value={chance} max={1} color={chance > 0.5 ? '#f87171' : '#4ade80'} height={6} label={<><span>Probabilidad de ganar su próximo combate ({STAGE_NAMES[Math.min(c.stage, 12)]})</span><b>{Math.round(chance * 100)}%</b></>} />
        )}
      </div>
    </div>
  );
}
