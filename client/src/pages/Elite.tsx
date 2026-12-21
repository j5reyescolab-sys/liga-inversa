import { Portrait, CreatureArt } from '../components/art';
import { Avatar } from '../components/Avatar';
import { LevelChip, SectionTitle, TypeBadge } from '../components/ui';
import { TYPE_META } from '../domain/constants';
import { elitePower } from '../domain/formulas';
import type { EliteTeamMember } from '../domain/types';
import { useGame } from '../store/GameProvider';

function TeamRow({ team, prefix }: { team: EliteTeamMember[]; prefix: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {team.map((m, i) => (
        <div key={m.name} className="flex w-[88px] flex-col items-center rounded-xl bg-black/25 py-1.5" style={{ border: `1px solid ${TYPE_META[m.type].color}44` }}>
          <CreatureArt id={`${prefix}-${i}-${m.name}`} type={m.type} size={52} />
          <div className="text-center text-[11px] font-bold leading-tight text-white">{m.name}</div>
          <div className="text-[10px] text-slate-400">Nv. {m.level}</div>
        </div>
      ))}
    </div>
  );
}

export function Elite() {
  const { state: s } = useGame();
  const ch = s.champion;
  return (
    <div className="space-y-6">
      <SectionTitle icon="👑" title="Alto Mando y Campeón" subtitle="La última muralla de la Liga. Por ahora es una vista de solo lectura: en próximas fases tendrán equipos editables, estadísticas y mejoras." />

      <section className="card relative overflow-hidden p-5" style={{ background: 'linear-gradient(135deg, rgba(251,191,36,.22), rgba(14,16,33,.95) 60%)', border: '1px solid rgba(251,191,36,.4)' }}>
        <div className="absolute -right-6 -top-6 text-[140px] opacity-10">👑</div>
        <div className="relative flex flex-wrap items-center gap-5">
          <Avatar cfg={s.player.avatar} size={112} square rounded={22} ring="#fbbf24" className="anim-float shrink-0 shadow-xl" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold uppercase tracking-widest text-amber-300">{ch.title}</div>
            <h2 className="font-display text-3xl font-extrabold text-white">{ch.name}</h2>
            <div className="mt-1 flex items-center gap-2"><LevelChip level={ch.level} /><span className="text-sm text-slate-300">⚔️ Poder {elitePower(ch.level)}</span></div>
          </div>
        </div>
        <div className="relative mt-4"><TeamRow team={ch.team} prefix="champ" /></div>
        <div className="relative mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
          <span className="rounded-lg border border-dashed border-white/15 px-2 py-1">🔒 Editar equipo</span>
          <span className="rounded-lg border border-dashed border-white/15 px-2 py-1">🔒 Mejoras del Campeón</span>
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-extrabold text-white">Alto Mando</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {s.elite.map((e, i) => {
            const color = TYPE_META[e.type].color;
            return (
              <div key={e.id} className="card anim-fade p-4" style={{ background: `linear-gradient(135deg, ${color}22, rgba(14,16,33,.95) 55%)` }}>
                <div className="flex gap-3">
                  <Portrait look={e.look} color={color} size={80} className="shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold uppercase tracking-widest" style={{ color }}>Miembro {i + 1}</div>
                    <h3 className="font-display text-lg font-extrabold text-white">{e.name}</h3>
                    <div className="text-xs text-slate-400">{e.title}</div>
                    <div className="mt-1 flex items-center gap-2"><TypeBadge type={e.type} /><LevelChip level={e.level} color={color} /></div>
                  </div>
                  <div className="text-right"><div className="text-[10px] uppercase text-slate-500">Poder</div><div className="text-xl font-extrabold text-amber-300">{elitePower(e.level)}</div></div>
                </div>
                <div className="mt-3"><TeamRow team={e.team} prefix={e.id} /></div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
