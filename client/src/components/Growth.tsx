import { CreatureArt } from './art';
import { TypeBadges } from './ui';
import { MAX_CREATURE_LEVEL, evolutionsOf, levelUpCost } from '../domain/growth';
import { useGame } from '../store/GameProvider';
import type { Creature } from '../domain/types';

/** Subir nivel y evolucionar, desde la ficha del Kurimon. */
export function Growth({ c }: { c: Creature }) {
  const { state: s, dispatch } = useGame();
  const cost = levelUpCost(c.level);
  const maxed = c.level >= MAX_CREATURE_LEVEL;
  const evos = evolutionsOf(c);
  return (
    <div className="card space-y-2 p-3">
      <div className="font-display text-sm font-extrabold text-white">🌱 Crecer</div>
      <button className="btn btn-gold w-full" disabled={maxed || s.resources.oro < cost} onClick={() => dispatch({ type: 'levelUp', creatureId: c.id })}>
        {maxed ? `Nivel ${c.level} (máx.)` : `⬆️ Subir a nivel ${c.level + 1} · 🪙 ${cost}`}
      </button>
      {evos.map(({ to, level, cost: price }) => (
        <div key={to.id} className="flex items-center gap-2 rounded-lg bg-black/25 p-2">
          <CreatureArt id={to.id} type={to.type} name={to.name} size={48} />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-white">{to.name}</div>
            <TypeBadges type={to.type} type2={to.type2} />
          </div>
          <button className="btn !py-1.5 text-xs" disabled={c.level < level || c.status === 'training' || s.resources.oro < price} onClick={() => dispatch({ type: 'evolve', creatureId: c.id, speciesId: to.id })}>
            {c.level < level ? `A nivel ${level}` : `✨ Evolucionar · 🪙 ${price}`}
          </button>
        </div>
      ))}
      {evos.length === 0 && <p className="text-[11px] text-slate-500">Ya está en su forma final.</p>}
    </div>
  );
}
