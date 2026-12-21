import { useState } from 'react';
import type { ReactNode } from 'react';
import { DONATION_URL, SPEED_COSTS } from '../domain/constants';
import { leagueLevel } from '../domain/formulas';
import { useGame } from '../store/GameProvider';
import { ROUTES } from '../store/useRoute';
import type { Route } from '../store/useRoute';
import { Avatar } from './Avatar';
import { CharacterEditor } from './CharacterEditor';
import { Drawer } from './ui';

function ResourceBar() {
  const { state } = useGame();
  const r = state.resources;
  const chip = (icon: string, v: number, color: string, title: string) => (
    <div title={title} className="flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-sm font-extrabold" style={{ color, border: `1px solid ${color}44` }}>
      <span>{icon}</span>
      {Math.floor(v).toLocaleString('es')}
    </div>
  );
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chip('💎', r.gemas, '#67e8f9', 'Gemas: las ganas cuando un aspirante supera o abandona tu Liga')}
      {chip('🏅', r.honor, '#f0abfc', 'Honor')}
    </div>
  );
}

function ProfileCard() {
  const { state, dispatch } = useGame();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="card card-hover mb-4 flex w-full items-center gap-3 p-2 text-left" title="Editar personaje">
        <Avatar cfg={state.player.avatar} size={44} square rounded={14} />
        <div className="min-w-0">
          <div className="truncate text-sm font-extrabold text-white">{state.player.name}</div>
          <div className="text-[11px] text-slate-400">✏️ Editar personaje</div>
        </div>
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} accent="#7c5cff" wide>
        <h2 className="mb-3 font-display text-xl font-extrabold text-white">Tu personaje</h2>
        <CharacterEditor
          initialName={state.player.name}
          initialLeague={state.leagueName}
          initialAvatar={state.player.avatar}
          submitLabel="Guardar cambios"
          onSubmit={(name, leagueName, avatar) => { dispatch({ type: 'setProfile', name, leagueName, avatar }); setOpen(false); }}
        />
        <button
          className="btn btn-ghost mt-6 w-full !text-red-300"
          onClick={() => { if (window.confirm('¿Empezar una partida nueva? Perderás todo el progreso actual.')) { dispatch({ type: 'reset' }); setOpen(false); } }}
        >
          Empezar partida nueva
        </button>
      </Drawer>
    </>
  );
}

function DonateButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-ghost w-full" onClick={() => setOpen(true)}>
        ☕ Apoyar el proyecto
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} accent="#fbbf24">
        <h2 className="font-display text-xl font-extrabold text-white">☕ Donación voluntaria</h2>
        <p className="mt-3 text-sm text-slate-300">
          Liga Inversa es <b>gratis</b> y <b>no es pay-to-win</b>. Nada se puede comprar: ni niveles, ni criaturas, ni recursos, ni mejoras.
        </p>
        <p className="mt-3 text-sm text-slate-300">
          Si quieres ayudar a mantener los servidores y el desarrollo, puedes donar. <b>La donación no da ninguna recompensa ni ventaja dentro del juego.</b>
        </p>
        {DONATION_URL ? (
          <a className="btn btn-gold mt-5" href={DONATION_URL} target="_blank" rel="noreferrer">
            Ir a la página de donación
          </a>
        ) : (
          <p className="mt-5 rounded-lg bg-black/30 p-3 text-xs text-slate-400">El enlace de donación aún no está configurado (ver DONATION_URL en domain/constants.ts).</p>
        )}
      </Drawer>
    </>
  );
}

export function Layout({ route, go, children }: { route: Route; go: (r: Route) => void; children: ReactNode }) {
  const { state, speed, setSpeed, dispatch } = useGame();
  return (
    <div className="flex min-h-screen">
      {/* Menú lateral (escritorio) */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/5 bg-black/30 p-4 backdrop-blur md:flex">
        <div className="mb-6">
          <div className="font-display text-xl font-extrabold leading-tight text-white">
            🏆 Liga <span className="text-gold">Inversa</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {state.leagueName} · Nivel {leagueLevel(state)}
          </div>
        </div>
        <ProfileCard />
        <nav className="flex flex-1 flex-col gap-1">
          {ROUTES.map((r) => (
            <button
              key={r.id}
              onClick={() => go(r.id)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold transition ${
                route === r.id ? 'bg-violet-500/20 text-white ring-1 ring-violet-400/50' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="text-lg">{r.icon}</span>
              {r.label}
            </button>
          ))}
        </nav>
        <DonateButton />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-white/5 bg-ink-950/80 px-4 py-2.5 backdrop-blur">
          <div className="font-display text-base font-extrabold text-white md:hidden">🏆 Liga Inversa</div>
          <ResourceBar />
          <div className="flex items-center gap-1 text-xs" title="Velocidad de la simulación">
            {[0, 1, 3, 8].map((v) => {
              const owned = v <= state.speedLevel;
              const cost = v === 3 || v === 8 ? SPEED_COSTS[v] : 0;
              const needPrev = v === 8 && state.speedLevel < 3;
              const afford = state.resources.gemas >= cost;
              return (
                <button
                  key={v}
                  disabled={!owned && (needPrev || !afford)}
                  title={owned ? undefined : needPrev ? 'Primero desbloquea la x3' : `Desbloquear x${v} para siempre: ${cost} gemas`}
                  onClick={() => {
                    if (!owned) dispatch({ type: 'unlockSpeed', speed: v as 3 | 8 });
                    setSpeed(v);
                  }}
                  className={`rounded-lg px-2 py-1 font-bold disabled:opacity-40 ${speed === v ? 'bg-violet-500 text-white' : 'bg-white/5 text-slate-400 hover:text-white'}`}
                >
                  {v === 0 ? '⏸' : owned ? `x${v}` : `🔒 x${v} · 💎${cost}`}
                </button>
              );
            })}
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 md:pb-10">{children}</main>
      </div>

      {/* Navegación móvil */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-ink-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {ROUTES.map((r) => (
          <button key={r.id} onClick={() => go(r.id)} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-bold ${route === r.id ? 'text-white' : 'text-slate-500'}`}>
            <span className={`text-xl ${route === r.id ? 'anim-float' : ''}`}>{r.icon}</span>
            {r.label.split(' ')[0]}
          </button>
        ))}
      </nav>
    </div>
  );
}
