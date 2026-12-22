import { formatDuration } from '../domain/formulas';
import { useGame } from '../store/GameProvider';
import type { Route } from '../store/useRoute';

/** Se abre cuando un aspirante supera la Liga: tiempo que tardó, gemas y mejoras nuevas. */
export function RewardModal({ go }: { go: (r: Route) => void }) {
  const { state: s, dispatch } = useGame();
  const r = s.pendingReward;
  if (!r) return null;
  const close = () => dispatch({ type: 'dismissReward' });
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="card anim-fade w-full max-w-md space-y-4 p-6 text-center" style={{ border: '1px solid rgba(251,191,36,.5)' }}>
        <div className="text-xs font-bold uppercase tracking-[0.3em] text-red-300">Tu Liga ha caído</div>
        <h2 className="font-display text-2xl font-extrabold text-white">{r.challenger} la superó entera</h2>
        <p className="text-sm text-slate-300">Tardó <b className="text-white">{formatDuration(r.ticks)}</b> en pasar los ocho gimnasios, el Alto Mando y el Campeón. Que el siguiente tarde mucho más.</p>
        <div className="rounded-2xl bg-cyan-400/10 py-4">
          <div className="text-xs uppercase tracking-wide text-cyan-200">Recibes</div>
          <div className="flex items-center justify-center gap-5 font-display text-4xl font-extrabold">
            <span className="text-amber-300">🪙 {r.oro.toLocaleString('es')}</span>
            <span className="text-cyan-300">💎 {r.gemas}</span>
          </div>
          <div className="mt-2 px-3 text-xs text-slate-400">Cuanto más tarde el aspirante, más recibes. Usa las gemas dentro de cada gimnasio.</div>
        </div>
        {r.unlocked.length > 0 && (
          <div className="rounded-xl bg-emerald-400/10 p-3 text-left text-sm">
            <div className="mb-1 font-bold text-emerald-300">✨ Novedades</div>
            <ul className="space-y-0.5 text-slate-200">{r.unlocked.map((u) => <li key={u}>• {u}</li>)}</ul>
          </div>
        )}
        <div className="flex gap-2">
          <button className="btn btn-ghost flex-1" onClick={close}>Cerrar</button>
          <button className="btn btn-gold flex-1" onClick={() => { close(); go('gimnasios'); }}>Reforzar la Liga</button>
        </div>
      </div>
    </div>
  );
}
