import { TRAINING_TICKS, TYPE_META } from '../domain/constants';
import { MAX_CREATURE_STAT, STAT_TRAIN_GAIN, canTrainStat, trainLimit, trainTotalLimit, trainedTotal, creaturePower, creatureXpToNext, statTrainCost, teamSizeOf } from '../domain/formulas';
import type { Dispatch } from 'react';
import type { Creature, GameAction, GameState, Leader } from '../domain/types';
import { CreatureArt } from './art';
import { speciesStats } from '../data/catalog';
import { ROLES, roleOf } from '../data/roles';
import { LevelChip, ProgressBar, RarityBadge, TypeBadges } from './ui';

export const STATUS_META = {
  available: { label: 'Disponible', color: '#4ade80' },
  training: { label: 'Entrenando', color: '#fb923c' },
  assigned: { label: 'Con un líder', color: '#60a5fa' },
  guarding: { label: 'Vigila el camino', color: '#c084fc' },
} as const;

export function StatusPill({ c, s }: { c: Creature; s?: GameState }) {
  const m = STATUS_META[c.status];
  const leader = s?.leaders.find((l) => l.id === c.leaderId);
  return (
    <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `${m.color}22`, color: m.color }}>
      {c.status === 'assigned' && leader ? `👤 ${leader.name.split(' ')[0]}` : m.label}
      {c.status === 'training' && ` · ${Math.ceil(((TRAINING_TICKS - c.trainingTicksLeft) / TRAINING_TICKS) * 100)}%`}
    </span>
  );
}

export function CreatureCard({
  c,
  s,
  selected,
  onClick,
}: {
  c: Creature;
  s: GameState;
  selected?: boolean;
  onClick?: () => void;
}) {
  const color = TYPE_META[c.type].color;
  return (
    <div
      onClick={onClick}
      className={`card card-hover anim-fade relative overflow-hidden p-3 ${selected ? 'ring-2' : ''}`}
      style={{ ['--accent' as string]: color, ...(selected ? { boxShadow: `0 0 0 2px ${color}` } : {}) }}
    >
      <div className="absolute inset-x-0 top-0 h-20 opacity-30" style={{ background: `radial-gradient(circle at 50% 0%, ${color}, transparent 70%)` }} />
      <div className="relative flex justify-between">
        <RarityBadge rarity={c.rarity} />
        <LevelChip level={c.level} color={color} />
      </div>
      <div className="relative flex justify-center py-1">
        <CreatureArt id={c.id} type={c.type} name={c.name} size={92} className="anim-float" />
      </div>
      <div className="relative text-center font-display text-base font-extrabold text-white">{c.name}</div>
      <div className="relative mt-1 flex items-center justify-center gap-1.5">
        <TypeBadges type={c.type} type2={c.type2} />
        <StatusPill c={c} s={s} />
      </div>
      <div className="relative mt-2">
        <ProgressBar value={c.xp} max={creatureXpToNext(c.level)} color={color} height={5} />
      </div>
    </div>
  );
}

export function StatGrid({ c, s, dispatch }: { c: Creature; s?: GameState; dispatch?: Dispatch<GameAction> }) {
  const base = speciesStats(c.name, c.type, c.rarity);
  const role = ROLES[roleOf(c.kuri ?? 0, base)];
  const rows: [string, string, keyof Creature['stats']][] = [
    ['❤️ PS', '#f87171', 'hp'],
    ['⚔️ Ataque', '#fb923c', 'atk'],
    ['🛡️ Defensa', '#60a5fa', 'def'],
    ['🔮 Ataque esp.', '#f472b6', 'sat'],
    ['🌀 Defensa esp.', '#a78bfa', 'sdf'],
    ['💨 Velocidad', '#4ade80', 'spd'],
  ];
  return (
    <div className="space-y-2">
      <div className="rounded-lg bg-black/25 px-3 py-2 text-xs text-slate-300">
        <b className="text-white">{role.icon} {role.label}</b> · {role.effect}
      </div>
      {dispatch && s && (
        <div className="flex justify-between text-[11px] text-slate-400">
          <span>Entrenamiento: <b className="text-white">{trainedTotal(c)}/{trainTotalLimit(c)}</b></span>
          <span>Máx. {trainLimit(c)} por estadística (sube con el nivel)</span>
        </div>
      )}
      {rows.map(([l, col, key]) => {
        const cost = statTrainCost(c, key);
        const times = c.training?.[key] ?? 0;
        const full = !canTrainStat(c, key);
        const v = c.stats[key];
        return (
          <div key={key}>
            <div className="mb-0.5 flex items-center justify-between text-xs text-slate-300">
              <span>{l}</span>
              <span className="flex items-center gap-2">
                <span title="Estadística base de la especie" className="text-[10px] text-slate-500">base {base[key]}</span>
                <b>{v}</b>
                {dispatch && s && (
                  <button title={`Entrenar +${STAT_TRAIN_GAIN[key]}`} disabled={full || (cost.oro ?? 0) > s.resources.oro} onClick={() => dispatch({ type: 'trainStat', creatureId: c.id, stat: key })} className="min-w-[5.5rem] rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold hover:bg-white/20 disabled:opacity-35">
                    {full ? `tope (${times})` : `+${STAT_TRAIN_GAIN[key]} · 🪙 ${cost.oro}`}
                  </button>
                )}
              </span>
            </div>
            <ProgressBar value={v} max={MAX_CREATURE_STAT} color={col} height={6} />
          </div>
        );
      })}
      <div className="text-right text-xs text-slate-400">
        Poder: <b className="text-amber-300">{creaturePower(c)}</b>
      </div>
    </div>
  );
}

export function TeamSlots({
  s,
  leader,
  onRemove,
  onAdd,
  onSelect,
  compact,
}: {
  s: GameState;
  leader: Leader;
  onRemove?: (creatureId: string) => void;
  onAdd?: () => void;
  onSelect?: (creatureId: string) => void;
  compact?: boolean;
}) {
  const members = leader.creatureIds.map((id) => s.creatures.find((c) => c.id === id)).filter((c): c is Creature => !!c);
  const size = compact ? 48 : 64;
  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: teamSizeOf(s, leader) }, (_, i) => {
        const c = members[i];
        if (!c) {
          return (
            <button
              key={i}
              disabled={!onAdd}
              onClick={onAdd}
              className="flex min-w-[72px] flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/15 py-2 text-xs text-slate-500 enabled:hover:border-white/40 enabled:hover:text-slate-200"
              style={{ minHeight: size + 34 }}
            >
              <span className="text-xl">＋</span>
              Libre
            </button>
          );
        }
        const color = TYPE_META[c.type].color;
        return (
          <div key={c.id} onClick={() => onSelect?.(c.id)}
            className={`relative flex min-w-[72px] flex-1 flex-col items-center rounded-xl bg-black/25 py-1.5 ${onSelect ? 'cursor-pointer transition hover:bg-white/10' : ''}`} style={{ border: `1px solid ${color}44` }}>
            <CreatureArt id={c.id} type={c.type} name={c.name} size={size} />
            <div className="text-[11px] font-bold text-white">{c.name}</div>
            <div className="text-[10px] text-slate-400">Nv. {c.level}</div>
            {onRemove && (
              <button
                title="Quitar del equipo"
                onClick={(e) => { e.stopPropagation(); onRemove(c.id); }}
                className="absolute right-1 top-1 rounded-full bg-black/50 px-1.5 text-[10px] text-slate-300 hover:bg-red-500/70"
              >
                ✕
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
