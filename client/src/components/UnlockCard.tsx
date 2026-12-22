import { gymIdOpen } from '../domain/gyms';
import { useGame } from '../store/GameProvider';

/** Una posibilidad que se abre con gemas. */
export function UnlockCard({ unlockKey, icon, label, hint, gems }: { unlockKey: string; icon: string; label: string; hint?: string; gems: number }) {
  const { state: s, dispatch } = useGame();
  const open = s.unlocks.includes(unlockKey);
  const gymClosed = unlockKey.startsWith('gym-') && !gymIdOpen(s, unlockKey.split(':')[0]);
  return (
    <div className={`flex flex-col rounded-xl p-2 text-center ${open ? 'bg-emerald-400/10' : 'bg-black/25'}`}>
      <div className="text-xs font-bold text-white">{icon} {label}</div>
      {hint && <div className="mt-0.5 flex-1 text-[10px] leading-tight text-slate-400">{hint}</div>}
      {open ? (
        <div className="mt-1.5 text-[11px] font-bold text-emerald-300">✓ Abierto</div>
      ) : (
        <button className="btn mt-1.5 w-full !py-1 text-[11px]" disabled={gymClosed || s.resources.gemas < gems} onClick={() => dispatch({ type: 'unlock', key: unlockKey })}>
          🔓 Abrir · 💎 {gems}
        </button>
      )}
    </div>
  );
}
