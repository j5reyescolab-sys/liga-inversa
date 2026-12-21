import { Portrait } from '../components/art';
import { Avatar } from '../components/Avatar';
import { ChallengerTrack } from '../components/ChallengerTrack';
import { ProgressBar } from '../components/ui';
import { FEATURE_UNLOCKS, maxActiveChallengers } from '../domain/constants';
import type { Feature } from '../domain/constants';
import { GYM_STATUS_META, clearsOf, formatDuration, gymDefense, gymDifficulty, gymStatus, leagueLevel, leagueProgress } from '../domain/formulas';
import { STAGE_NAMES, TYPE_META } from '../domain/constants';
import type { LogKind } from '../domain/types';
import { useGame } from '../store/GameProvider';
import { ROUTES } from '../store/useRoute';
import type { Route } from '../store/useRoute';

const LOG_ICON: Record<LogKind, string> = { defensa: '🛡️', derrota: '💥', avance: '➡️', mejora: '⬆️', liga: '🚨', sistema: '📣' };

function Progression() {
  const { state: s } = useGame();
  const clears = clearsOf(s);
  const next = (Object.entries(FEATURE_UNLOCKS) as [Feature, { clears: number; label: string }][])
    .filter(([, f]) => f.clears > clears)
    .sort((a, b) => a[1].clears - b[1].clears);
  const unlocked = Object.values(FEATURE_UNLOCKS).filter((f) => f.clears <= clears);
  const active = s.challengers.length;
  const max = maxActiveChallengers(clears);
  return (
    <section className="card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-extrabold text-white">🧗 Tu progreso</div>
          <div className="text-xs text-slate-400">
            Ligas superadas: <b className="text-white">{clears}</b> · Aspirantes en la Liga: <b className="text-white">{active}/{max}</b>
            {active < max && s.nextArrival > 0 && <> · Próximo en <b className="text-amber-300">{formatDuration(s.nextArrival)}</b></>}
          </div>
        </div>
        <div className="rounded-xl bg-cyan-400/10 px-3 py-1.5 text-sm font-bold text-cyan-300">💎 {Math.floor(s.resources.gemas).toLocaleString('es')}</div>
      </div>
      {clears === 0 ? (
        <p className="rounded-lg bg-amber-400/10 p-3 text-sm text-amber-200">Un aspirante está recorriendo tu Liga. De momento no puedes cambiar nada: míralo avanzar en el <b>Mapa</b>. Cuando la supere, recibirás gemas y se desbloquearán tus primeras mejoras.</p>
      ) : (
        <p className="text-xs text-slate-400">Las gemas solo llegan cuando un aspirante supera tu Liga (más cuanto más tarde) o la abandona. Gástalas con cabeza.</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {unlocked.map((f) => <span key={f.label} className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">🔓 {f.label}</span>)}
        {next.map(([k, f]) => <span key={k} className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-slate-500">🔒 {f.label} · {f.clears} {f.clears === 1 ? 'superación' : 'superaciones'}</span>)}
      </div>
    </section>
  );
}

export function Dashboard({ go }: { go: (r: Route) => void }) {
  const { state: s } = useGame();
  const progress = leagueProgress(s);
  const lvl = leagueLevel(s);

  return (
    <div className="space-y-5">
      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className="absolute -right-10 -top-10 text-[160px] opacity-[.07]">🏆</div>
        <div className="relative flex flex-wrap items-center gap-4">
          <Avatar cfg={s.player.avatar} size={84} square rounded={18} ring="#fbbf24" className="anim-float shrink-0 shadow-lg" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold uppercase tracking-widest text-amber-300">Campeón · Nivel {s.champion.level}</div>
            <h1 className="font-display text-3xl font-extrabold text-white">{s.leagueName}</h1>
            <div className="text-sm text-slate-300">{s.player.name} · <span className="text-red-300">derrotado por {s.nemesis.name}</span>. Que nadie vuelva a ganar fácil.</div>
            <div className="mt-1 text-sm text-slate-400">Nivel de Liga <b className="text-white">{lvl}</b> · {s.totals.defensesWon} defensas · {s.totals.leagueBreaches} brechas</div>
          </div>
          <div className="w-full sm:w-64">
            <ProgressBar value={progress} max={1} color="#fbbf24" height={12} label={`Progreso general · ${Math.round(progress * 100)}%`} shine />
            <p className="mt-1 text-[11px] text-slate-500">Mejora gimnasios y fortificaciones hasta el máximo.</p>
          </div>
        </div>
      </section>

      <Progression />

      <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ['⚔️', 'Aspirantes activos', s.challengers.length, '#fb923c'],
          ['🏟️', 'Gimnasios', s.gyms.length, '#a78bfa'],
          ['🐾', 'Criaturas', s.creatures.length, '#4ade80'],
          ['🏅', 'Honor', s.resources.honor, '#f0abfc'],
          ['⏱️', s.totals.leagueBreaches ? 'Tiempo medio en superarte' : 'Nadie te ha superado', s.totals.leagueBreaches ? formatDuration(Math.round(s.totals.clearTicksTotal / s.totals.leagueBreaches)) : '—', '#fbbf24'],
        ].map(([icon, label, value, color]) => (
          <div key={label as string} className="card p-4">
            <div className="text-2xl">{icon}</div>
            <div className="mt-1 text-2xl font-extrabold" style={{ color: color as string }}>{value}</div>
            <div className="text-xs text-slate-400">{label}</div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-2 font-display text-lg font-extrabold text-white">Accesos rápidos</h2>
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {ROUTES.filter((r) => r.id !== 'panel').map((r) => (
            <button key={r.id} onClick={() => go(r.id)} className="card card-hover flex flex-col items-center gap-1 py-3 text-sm font-bold text-white">
              <span className="text-2xl">{r.icon}</span>
              {r.label}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-5">
        <section className="lg:col-span-3">
          <h2 className="mb-2 font-display text-lg font-extrabold text-white">Estado de los gimnasios</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {s.gyms.map((g) => {
              const st = gymStatus(s, g);
              const m = GYM_STATUS_META[st];
              const leader = s.leaders.find((l) => l.id === g.leaderId)!;
              const color = TYPE_META[g.type].color;
              return (
                <button key={g.id} onClick={() => go('gimnasios')} className="card card-hover flex items-center gap-3 p-3 text-left" style={{ ['--accent' as string]: color }}>
                  <Portrait look={leader.look} color={color} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-extrabold text-white">#{g.number} {g.name}</div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span style={{ color: m.color }}>● {m.label}</span>
                      <span>Nv. {g.level}</span>
                      <span>⚔️ {gymDefense(s, g)}</span>
                    </div>
                    <div className="mt-1"><ProgressBar value={gymDifficulty(gymDefense(s, g))} max={10} color={color} height={4} /></div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-5 lg:col-span-2">
          <div>
            <h2 className="mb-2 font-display text-lg font-extrabold text-white">Aspirantes en marcha</h2>
            <div className="space-y-2">
              {s.challengers.map((c) => (
                <div key={c.id} className="card p-3">
                  <div className="mb-1.5 flex justify-between text-sm">
                    <b className="text-white">{c.name}</b>
                    <span className="text-xs text-slate-400">{STAGE_NAMES[Math.min(c.stage, 12)]}</span>
                  </div>
                  <ChallengerTrack ch={c} />
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-2 font-display text-lg font-extrabold text-white">Actividad reciente</h2>
            <div className="card max-h-80 space-y-1.5 overflow-y-auto p-3">
              {s.log.slice(0, 14).map((e) => (
                <div key={e.id} className="anim-fade flex gap-2 text-xs text-slate-300">
                  <span>{LOG_ICON[e.kind]}</span>
                  <span className="flex-1">{e.text}</span>
                  <span className="shrink-0 text-slate-600">{new Date(e.ts).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
