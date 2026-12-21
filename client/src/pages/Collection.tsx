import { useState } from 'react';
import { CreatureCard } from '../components/creature';
import { CreatureDetailBody } from '../components/CreatureDetail';
import { ActionButton, Drawer, LockNote, SectionTitle } from '../components/ui';
import { CREATURE_TYPES, TYPE_META } from '../domain/constants';
import { TRAIN_CREATURE_COST, isUnlocked, lockText, specialtyBonus, teamSizeOf } from '../domain/formulas';
import type { CreatureStatus, CreatureType } from '../domain/types';
import { useGame } from '../store/GameProvider';

export function Collection() {
  const { state: s, dispatch } = useGame();
  const [type, setType] = useState<CreatureType | 'all'>('all');
  const [status, setStatus] = useState<CreatureStatus | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = s.creatures.filter((c) => (type === 'all' || c.type === type) && (status === 'all' || c.status === status));
  const sel = s.creatures.find((c) => c.id === selectedId) ?? null;
  const pill = (active: boolean) => `rounded-full px-3 py-1 text-xs font-bold transition ${active ? 'bg-violet-500 text-white' : 'bg-white/5 text-slate-400 hover:text-white'}`;

  return (
    <div>
      <SectionTitle icon="🐾" title="Colección" subtitle={`${s.creatures.length} criaturas. Selecciona una para ver sus estadísticas, entrenarla o asignarla a un líder.`} />
      <div className="mb-4 space-y-2">
        <div className="flex flex-wrap gap-1.5">
          <button className={pill(type === 'all')} onClick={() => setType('all')}>Todos</button>
          {CREATURE_TYPES.map((t) => (
            <button key={t} className={pill(type === t)} onClick={() => setType(t)}>{TYPE_META[t].icon} {TYPE_META[t].label}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'available', 'training', 'assigned', 'guarding'] as const).map((st) => (
            <button key={st} className={pill(status === st)} onClick={() => setStatus(st)}>
              {{ all: 'Cualquier estado', available: 'Disponibles', training: 'Entrenando', assigned: 'Asignadas', guarding: 'Guardianes' }[st]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {list.map((c) => (
          <CreatureCard key={c.id} c={c} s={s} selected={c.id === selectedId} onClick={() => setSelectedId(c.id)} />
        ))}
      </div>
      {list.length === 0 && <p className="py-10 text-center text-slate-500">Ninguna criatura coincide con el filtro.</p>}

      <Drawer open={!!sel} onClose={() => setSelectedId(null)} accent={sel ? TYPE_META[sel.type].color : undefined}>
        {sel && (
          <CreatureDetailBody c={sel} s={s} dispatch={dispatch}>
            {sel.status === 'available' && (
              <>
                <ActionButton label="🏋️ Entrenar" cost={TRAIN_CREATURE_COST} resources={s.resources} lock={lockText(s, 'creatureTrain')} onClick={() => dispatch({ type: 'trainCreature', creatureId: sel.id })} />
                <div>
                  <div className="mb-2 text-sm font-bold text-white">Asignar a un líder</div>
                  {!isUnlocked(s, 'teamEdit') && <div className="mb-2"><LockNote text={lockText(s, 'teamEdit') ?? ''} /></div>}
                  <div className="space-y-1.5">
                    {s.leaders.map((l) => {
                      const size = teamSizeOf(s, l);
                      const full = l.creatureIds.length >= size;
                      const match = l.specialty === sel.type;
                      return (
                        <button
                          key={l.id}
                          disabled={full || !isUnlocked(s, 'teamEdit')}
                          onClick={() => dispatch({ type: 'assign', creatureId: sel.id, leaderId: l.id })}
                          className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-left text-sm enabled:hover:bg-white/10 disabled:opacity-40"
                        >
                          <span className="text-white">{TYPE_META[l.specialty].icon} {l.name}</span>
                          <span className="text-xs text-slate-400">{match && <b className="mr-2 text-emerald-400">+{Math.round(specialtyBonus(l) * 100)}% afín</b>}{l.creatureIds.length}/{size}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
            {sel.status === 'assigned' && (
              <button className="btn btn-ghost w-full" disabled={!isUnlocked(s, 'teamEdit')} onClick={() => dispatch({ type: 'unassign', creatureId: sel.id })}>↩ Retirar del equipo del líder</button>
            )}
            {sel.status === 'guarding' && (
              <button className="btn btn-ghost w-full" disabled={!isUnlocked(s, 'guardians')} onClick={() => dispatch({ type: 'removeGuard', creatureId: sel.id })}>↩ Retirar del camino (tramo {sel.guardSegment})</button>
            )}
            {sel.status === 'training' && <p className="rounded-lg bg-orange-500/10 p-3 text-center text-sm text-orange-300">Entrenando… volverá a estar disponible en unos ciclos.</p>}
          </CreatureDetailBody>
        )}
      </Drawer>
    </div>
  );
}
