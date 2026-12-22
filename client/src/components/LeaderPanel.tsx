import { Portrait } from './art';
import { ActionButton, LevelChip, ProgressBar, TypeBadge } from './ui';
import { LEADER_STAT_META, MAX_LEADER_STAT, TYPE_META, gymKey } from '../domain/constants';
import {
  isUnlocked, leaderAtMax, leaderBoost, relayChance, superEffectiveResist, leaderMaxLevel, leaderStatCost, leaderUpgradeCost,
  leaderXpToNext, lockText, specialtyBonus, statAtMax, 
} from '../domain/formulas';
import type { Leader, LeaderStatKey } from '../domain/types';
import { useGame } from '../store/GameProvider';

/** Todo lo del líder de un gimnasio: nivel, experiencia, atributos y sus efectos. */
export function LeaderPanel({ leader: l }: { leader: Leader }) {
  const { state: s, dispatch } = useGame();
  const color = TYPE_META[l.specialty].color;
  return (
    <div className="card overflow-hidden">
      <div className="flex gap-3 p-3" style={{ background: `linear-gradient(120deg, ${color}25, transparent 60%)` }}>
        <Portrait look={l.look} color={color} size={72} className="shrink-0 rounded-2xl shadow-lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-base font-extrabold text-white">{l.name}</h3>
            <LevelChip level={l.level} color={color} />
          </div>
          <div className="text-xs text-slate-400">{l.title}</div>
          <div className="mt-1"><TypeBadge type={l.specialty} /></div>
          <div className="mt-2">
            <ProgressBar value={l.xp} max={leaderXpToNext(l.level)} color={color} height={6} label={<><span>XP (sube al defender)</span><span>{l.xp}/{leaderXpToNext(l.level)}</span></>} />
          </div>
        </div>
        <div className="text-right" title="El nivel del líder mejora vida, ataque y defensa de sus Kurimons">
          <div className="text-[10px] uppercase text-slate-500">Sus Kurimons</div>
          <div className="text-xl font-extrabold text-amber-300">+{Math.round(leaderBoost(l) * 100)}%</div>
          <div className="text-[10px] text-slate-500">por su nivel</div>
        </div>
      </div>
      <div className="space-y-2 p-3 pt-2">
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(LEADER_STAT_META) as LeaderStatKey[]).map((k) => (
            <div key={k} className="rounded-xl bg-black/25 p-2" title={LEADER_STAT_META[k].hint}>
              <div className="flex justify-between text-[11px] text-slate-300"><span>{LEADER_STAT_META[k].icon} {LEADER_STAT_META[k].label}</span><b>{l.stats[k]}</b></div>
              <ProgressBar value={l.stats[k]} max={MAX_LEADER_STAT} color={color} height={4} />
              <div className="mt-1 text-[10px] leading-tight text-slate-400">
                {k === 'estrategia' && `Acierta el relevo el ${Math.round(relayChance(l) * 100)}% de las veces`}
                {k === 'resistencia' && `Golpes súper eficaces: ${Math.round(superEffectiveResist(l) * 100)}% menos de daño extra`}
                {k === 'carisma' && `Los de tipo ${TYPE_META[l.specialty].label} pegan un ${Math.round((specialtyBonus(l) / 1.2) * 100)}% más`}
              </div>
              <button
                className="btn btn-ghost mt-1.5 w-full !px-1 !py-1 text-[11px]"
                disabled={!isUnlocked(s, gymKey(l.gymId, 'nivel')) || statAtMax(l, k) || (leaderStatCost(l, k).oro ?? 0) > s.resources.oro}
                onClick={() => dispatch({ type: 'trainLeaderStat', leaderId: l.id, stat: k })}
              >
                {isUnlocked(s, gymKey(l.gymId, 'nivel')) ? `+2 · 🪙 ${leaderStatCost(l, k).oro}` : '🔒'}
              </button>
            </div>
          ))}
        </div>
        <ActionButton label={`Subir líder a nivel ${l.level + 1}`} cost={leaderUpgradeCost(l)} resources={s.resources} maxed={leaderAtMax(l)} lock={lockText(s, gymKey(l.gymId, 'nivel'))} variant="gold" onClick={() => dispatch({ type: 'upgradeLeader', leaderId: l.id })} />
        <div className="text-center text-[10px] text-slate-600">Nivel máx. de este líder: {leaderMaxLevel(l)}. Los atributos se explican debajo de cada barra.</div>
      </div>
    </div>
  );
}
