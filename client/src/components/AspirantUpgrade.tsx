import { ASPIRANT_SLOT_COSTS, clearsForSlot } from '../domain/constants';
import { useGame } from '../store/GameProvider';

/** Mejora "Más aspirantes": de 1 a 5 a la vez. */
export function AspirantUpgrade() {
  const { state: s, dispatch } = useGame();
  const next = s.aspirantSlots + 1;
  const cost = ASPIRANT_SLOT_COSTS[next];
  const locked = !!cost && s.totals.leagueBreaches < clearsForSlot(next);
  return (
    <div className="card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <div className="font-display font-extrabold text-white">⚔️ Más aspirantes · {s.aspirantSlots} de 5</div>
        <div className="mt-1 flex gap-1.5" aria-hidden>
          {[1, 2, 3, 4, 5].map((n) => <span key={n} className={`h-2 w-8 rounded-full ${n <= s.aspirantSlots ? 'bg-amber-300' : 'bg-white/10'}`} />)}
        </div>
        <p className="mt-2 max-w-md text-xs text-slate-400">
          {!cost
            ? 'Ya tienes el máximo de aspirantes a la vez.'
            : locked
              ? `El siguiente nivel se desbloquea cuando superen tu Liga ${clearsForSlot(next)} ${clearsForSlot(next) === 1 ? 'vez' : 'veces'} (llevas ${s.totals.leagueBreaches}).`
              : 'Más aspirantes a la vez significa más combates y más oro y gemas. Van llegando de uno en uno.'}
        </p>
      </div>
      {cost && (
        <button className="btn btn-gold" disabled={locked || s.resources.oro < cost} onClick={() => dispatch({ type: 'buyAspirantSlot' })}>
          Subir a {next} · 🪙 {cost.toLocaleString('es')}
        </button>
      )}
    </div>
  );
}
