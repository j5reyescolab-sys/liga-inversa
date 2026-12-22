import { createPortal } from 'react-dom';
import type { CSSProperties, ReactNode } from 'react';
import { RARITY_META, TYPE_META } from '../domain/constants';
import type { Cost, CreatureType, Rarity, Resources } from '../domain/types';
import { canAfford } from '../domain/formulas';

export function ProgressBar({
  value,
  max = 1,
  color = '#7c5cff',
  label,
  height = 8,
  shine = false,
}: {
  value: number;
  max?: number;
  color?: string;
  label?: ReactNode;
  height?: number;
  shine?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      {label && <div className="mb-1 flex justify-between text-[11px] text-slate-400">{label}</div>}
      <div className="overflow-hidden rounded-full bg-black/40" style={{ height }}>
        <div
          className="relative h-full rounded-full transition-[width] duration-500"
          style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}cc)` }}
        >
          {shine && <div className="bar-shine absolute inset-0" />}
        </div>
      </div>
    </div>
  );
}

export function TypeBadge({ type }: { type: CreatureType }) {
  const m = TYPE_META[type];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
      style={{ background: `${m.color}22`, color: m.color, border: `1px solid ${m.color}55` }}
    >
      {m.icon} {m.label}
    </span>
  );
}

/** Uno o dos tipos de un bicho. */
export function TypeBadges({ type, type2 }: { type: CreatureType; type2?: CreatureType }) {
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-1">
      <TypeBadge type={type} />
      {type2 && <TypeBadge type={type2} />}
    </span>
  );
}

export function RarityBadge({ rarity }: { rarity: Rarity }) {
  const m = RARITY_META[rarity];
  return (
    <span className="text-[11px] font-bold" style={{ color: m.color }} title={m.label}>
      {'★'.repeat(m.stars)}
      <span className="ml-1 hidden sm:inline">{m.label}</span>
    </span>
  );
}

export function LevelChip({ level, color = '#fbbf24' }: { level: number; color?: string }) {
  return (
    <span
      className="rounded-md px-1.5 py-0.5 text-[11px] font-extrabold"
      style={{ background: `${color}22`, color, border: `1px solid ${color}55` }}
    >
      Nv. {level}
    </span>
  );
}

export function SectionTitle({ icon, title, subtitle, right }: { icon: string; title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
          <span className="mr-2">{icon}</span>
          {title}
        </h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-400">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function CostLabel({ cost, resources }: { cost: Cost; resources: Resources }) {
  return (
    <span className="inline-flex gap-2 text-[12px] font-bold">
      {cost.oro !== undefined && <span className={cost.oro > resources.oro ? 'text-red-400' : 'text-amber-300'}>🪙 {cost.oro.toLocaleString('es')}</span>}
      {cost.gemas !== undefined && <span className={cost.gemas > resources.gemas ? 'text-red-400' : 'text-cyan-300'}>💎 {cost.gemas}</span>}
    </span>
  );
}

/** Aviso de mejora bloqueada. */
export function LockNote({ text }: { text: string }) {
  return <div className="rounded-lg border border-dashed border-white/15 bg-black/20 px-3 py-2 text-xs text-slate-400">🔒 {text}</div>;
}

export function ActionButton({
  label,
  cost,
  resources,
  onClick,
  disabled,
  maxed,
  lock,
  variant = 'primary',
}: {
  label: string;
  cost: Cost;
  resources: Resources;
  onClick: () => void;
  disabled?: boolean;
  maxed?: boolean;
  /** Texto del candado; si existe, el botón está bloqueado. */
  lock?: string | null;
  variant?: 'primary' | 'gold';
}) {
  const afford = canAfford(resources, cost);
  return (
    <div>
      <button
        className={`btn w-full flex-col !gap-0.5 ${variant === 'gold' ? 'btn-gold' : ''}`}
        disabled={!!lock || maxed || disabled || !afford}
        onClick={onClick}
      >
        <span>{lock ? `🔒 ${label}` : maxed ? `${label} (máx.)` : label}</span>
        {!maxed && !lock && <CostLabel cost={cost} resources={resources} />}
      </button>
      {lock && <div className="mt-1 text-center text-[10px] leading-tight text-slate-500">{lock}</div>}
    </div>
  );
}

export function Drawer({ open, onClose, children, accent = '#7c5cff', wide = false }: { open: boolean; onClose: () => void; children: ReactNode; accent?: string; wide?: boolean }) {
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm" onClick={onClose}>
      <aside
        className={`anim-slide card h-full w-full ${wide ? 'max-w-3xl' : 'max-w-md'} overflow-y-auto !rounded-none !rounded-l-2xl p-5`}
        style={{ borderLeft: `2px solid ${accent}` } as CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="btn btn-ghost mb-3 !py-1" onClick={onClose}>
          ✕ Cerrar
        </button>
        {children}
      </aside>
    </div>,
    document.body,
  );
}

export function Stat({ label, value, icon }: { label: string; value: ReactNode; icon?: string }) {
  return (
    <div className="rounded-lg bg-black/25 px-2 py-1.5 text-center">
      <div className="text-[10px] uppercase tracking-wide text-slate-500">
        {icon} {label}
      </div>
      <div className="text-sm font-extrabold text-white">{value}</div>
    </div>
  );
}
