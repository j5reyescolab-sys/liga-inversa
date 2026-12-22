import { FirstSteps } from '../components/FirstSteps';
import { gymOpen, gymVisitorsNeeded, visitorsOf } from '../domain/gyms';
import { Portrait } from '../components/art';
import { Avatar } from '../components/Avatar';
import { ChallengerTrack } from '../components/ChallengerTrack';
import { ProgressBar } from '../components/ui';
import { GIVEUPS_PER_GEM, GLOBAL_PERKS, GYM_PERKS } from '../domain/constants';
import { GYM_STATUS_META, clearsOf, formatDuration, gymDefense, gymDifficulty, gymStatus, leagueLevel, leagueProgress } from '../domain/formulas';
import { STAGE_NAMES, TYPE_META } from '../domain/constants';
import type { LogKind } from '../domain/types';
import { useGame } from '../store/GameProvider';
import { ROUTES } from '../store/useRoute';
import type { Go } from '../store/useRoute';

const LOG_ICON: Record<LogKind, string> = { defensa: '🛡️', derrota: '💥', avance: '➡️', mejora: '⬆️', liga: '🚨', sistema: '📣' };

function Progression() {
  const { state: s } = useGame();
  const clears = clearsOf(s);
  const total = Object.keys(GYM_PERKS).length * s.gyms.length + Object.keys(GLOBAL_PERKS).length;
  const nextGym = s.gyms.find((g) => !gymOpen(s, g.number));
  const open = s.unlocks.length;
  return (
    <section className="card p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-extrabold text-white">Tu progreso</h2>
        <span className="text-xs text-slate-400">
          {clears === 1 ? '1 vez superada' : `${clears} veces superada`}
          {s.challengers.length < s.aspirantSlots && s.nextArrival > 0 && <> · próximo aspirante en <b className="text-amber-300">{formatDuration(s.nextArrival)}</b></>}
        </span>
      </div>
      <div className="mt-3"><ProgressBar value={open} max={total} color="#67e8f9" height={8} label={`Posibilidades abiertas: ${open} de ${total}`} /></div>
      {nextGym && <p className="mt-2 text-xs text-slate-400">Siguiente: <b className="text-white">Gimnasio {nextGym.number}</b> y su zona al atender {gymVisitorsNeeded(nextGym.number)} aspirantes ({visitorsOf(s)}/{gymVisitorsNeeded(nextGym.number)}).</p>}
      <p className="mt-2 text-sm text-slate-300">
        {s.resources.gemas > 0
          ? <>Tienes <b className="text-cyan-300">💎 {s.resources.gemas}</b>: entra en un gimnasio y elige qué abrir.</>
          : clears === 0
            ? 'Un aspirante está recorriendo tu Liga. Cuando te supere recibirás oro y tu primera gema.'
            : `El oro sirve para mejorar. Ganas gemas cuando te superan (más cuanto más tarden) y una cada 4 aspirantes que se rindan: llevas ${s.totals.challengersDefeated % GIVEUPS_PER_GEM} de ${GIVEUPS_PER_GEM}.`}
      </p>
    </section>
  );
}

export function Dashboard({ go }: { go: Go }) {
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

      <FirstSteps go={go} />

      <Progression />

      <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ['⚔️', 'Aspirantes activos', s.challengers.length, '#fb923c'],
          ['🏟️', 'Gimnasios', s.gyms.length, '#a78bfa'],
          ['🐾', 'Kurimons', s.creatures.length, '#4ade80'],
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
        <div className="grid grid-cols-3 gap-2 md:grid-cols-4">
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
