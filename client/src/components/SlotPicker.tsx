import { useState } from 'react';
import { CreatureArt } from './art';
import { CreaturePicker } from './CreatureDetail';
import { LockNote, RarityBadge, TypeBadges } from './ui';
import { CATALOG } from '../data/catalog';
import { CREATURE_TYPES, TYPE_META } from '../domain/constants';
import { isUnlocked, lockText, specialtyBonus, teamSizeOf } from '../domain/formulas';
import { ratioVs, typesOf } from '../domain/typechart';
import type { CreatureType, Leader } from '../domain/types';
import { useGame } from '../store/GameProvider';

/** Qué meter en un hueco libre: un bicho que ya tienes, o comprar uno nuevo allí mismo con su precio. */
export function SlotPicker({ leader, onFull }: { leader: Leader; onFull: () => void }) {
  const { state: s, dispatch } = useGame();
  const [tab, setTab] = useState<'mine' | 'buy'>('mine');
  const [type, setType] = useState<CreatureType | 'all'>(leader.specialty);
  const free = s.creatures.filter((c) => c.status === 'available').length;
  const teamLock = lockText(s, 'teamEdit');
  const buyLock = lockText(s, 'buyCreatures');
  const bonus = Math.round(specialtyBonus(leader) * 100);
  const size = teamSizeOf(s, leader);
  const closeIfFull = () => { if (leader.creatureIds.length + 1 >= size) onFull(); };
  const pill = (a: boolean) => `rounded-full px-2.5 py-1 text-[11px] font-bold ${a ? 'bg-violet-500 text-white' : 'bg-white/5 text-slate-400 hover:text-white'}`;

  const rows = CATALOG.filter((e) => type === 'all' || typesOf(e).includes(type))
    .map((e) => {
      const defs = [{ types: typesOf(e), moves: typesOf(e) }];
      const vals = s.challengers.flatMap((ch) => ch.team.map((m) => ratioVs(typesOf(m), defs)));
      return { e, adv: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 1 };
    })
    .sort((a, b) => b.adv - a.adv);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button className={pill(tab === 'mine')} onClick={() => setTab('mine')}>🐾 Mis Kurimons libres ({free})</button>
        <button className={pill(tab === 'buy')} onClick={() => setTab('buy')}>🛒 Comprar uno nuevo</button>
      </div>
      {teamLock && <LockNote text={`Equipo: ${teamLock}`} />}
      {tab === 'buy' && buyLock && <LockNote text={`Tienda: ${buyLock}`} />}

      {tab === 'mine' ? (
        <CreaturePicker s={s} leader={leader} disabled={!isUnlocked(s, 'teamEdit')} onPick={(c) => { dispatch({ type: 'assign', creatureId: c.id, leaderId: leader.id }); closeIfFull(); }} />
      ) : (
        <>
          <p className="text-xs text-slate-400">Tienes <b className="text-cyan-300">💎 {Math.floor(s.resources.gemas).toLocaleString('es')}</b>. El Kurimon se compra y entra directo en este hueco. Los de tipo {TYPE_META[leader.specialty].label} dan +{bonus}% con este líder.</p>
          <div className="flex flex-wrap gap-1">
            <button className={pill(type === 'all')} onClick={() => setType('all')}>Todos</button>
            {CREATURE_TYPES.map((t) => <button key={t} className={pill(type === t)} onClick={() => setType(t)}>{TYPE_META[t].icon}</button>)}
          </div>
          <div className="space-y-2">
            {rows.map(({ e, adv }) => {
              const afford = s.resources.gemas >= e.price;
              const dis = !!teamLock || !!buyLock || !afford;
              return (
                <button key={e.id} disabled={dis} onClick={() => { dispatch({ type: 'buyAndAssign', catalogId: e.id, leaderId: leader.id }); closeIfFull(); }} className="card card-hover flex w-full items-center gap-3 p-2 text-left disabled:opacity-50" style={{ ['--accent' as string]: TYPE_META[e.type].color }}>
                  <CreatureArt id={e.id} type={e.type} name={e.name} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-white">{e.name} <RarityBadge rarity={e.rarity} /></div>
                    <div className="text-xs text-slate-400">❤️{e.stats.hp} ⚔️{e.stats.atk} 🛡️{e.stats.def} 💨{e.stats.spd}</div>
                  </div>
                  <TypeBadges type={e.type} type2={e.type2} />
                  <b className="w-10 text-right text-xs" style={{ color: adv > 1.15 ? '#4ade80' : adv < 0.9 ? '#f87171' : '#cbd5e1' }}>x{adv.toFixed(1)}</b>
                  <b className={`w-16 text-right text-sm ${afford ? 'text-cyan-300' : 'text-red-400'}`}>💎 {e.price}</b>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
