import { useState } from 'react';
import { CreatureArt } from '../components/art';
import { CreatureCard, StatGrid, StatusPill } from '../components/creature';
import { ActionButton, CostLabel, Drawer, LevelChip, ProgressBar, RarityBadge, SectionTitle, TypeBadge } from '../components/ui';
import { CREATURE_TYPES, MAX_MOVES, TYPE_META } from '../domain/constants';
import { TRAIN_CREATURE_COST, creatureXpToNext, learnMoveCost, teamSizeOf } from '../domain/formulas';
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
          <div className="space-y-4">
            <div className="text-center">
              <CreatureArt id={sel.id} type={sel.type} size={140} className="anim-float mx-auto" />
              <h2 className="font-display text-2xl font-extrabold text-white">{sel.name}</h2>
              <div className="mt-1 flex items-center justify-center gap-2">
                <TypeBadge type={sel.type} />
                <RarityBadge rarity={sel.rarity} />
                <LevelChip level={sel.level} color={TYPE_META[sel.type].color} />
              </div>
              <div className="mt-2"><StatusPill c={sel} s={s} /></div>
            </div>
            <ProgressBar value={sel.xp} max={creatureXpToNext(sel.level)} color={TYPE_META[sel.type].color} label={<><span>Experiencia</span><span>{sel.xp}/{creatureXpToNext(sel.level)}</span></>} />
            <StatGrid c={sel} />

            <div className="card space-y-2 p-3">
              <div className="font-display text-sm font-extrabold text-white">⚔️ Ataques ({sel.moves.length}/{MAX_MOVES})</div>
              <div className="flex flex-wrap gap-1.5">
                {sel.moves.map((m, i) => (
                  <span key={m} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold" style={{ background: `${TYPE_META[m].color}22`, color: TYPE_META[m].color, border: `1px solid ${TYPE_META[m].color}55` }}>
                    {TYPE_META[m].icon} {TYPE_META[m].label}{i === 0 && <span className="text-[10px] opacity-60"> · innato</span>}
                    {i > 0 && <button title="Olvidar" onClick={() => dispatch({ type: 'forgetMove', creatureId: sel.id, moveType: m })} className="ml-1 opacity-70 hover:opacity-100">✕</button>}
                  </span>
                ))}
              </div>
              {sel.moves.length < MAX_MOVES && (
                <>
                  <div className="text-[11px] text-slate-400">Enseñar un ataque de otro tipo · <CostLabel cost={learnMoveCost(sel)} resources={s.resources} /></div>
                  <div className="flex flex-wrap gap-1">
                    {CREATURE_TYPES.filter((t) => !sel.moves.includes(t)).map((t) => (
                      <button key={t} title={TYPE_META[t].label} disabled={(learnMoveCost(sel).esencia ?? 0) > s.resources.esencia} onClick={() => dispatch({ type: 'learnMove', creatureId: sel.id, moveType: t })} className="rounded-md bg-white/5 px-1.5 py-1 text-xs hover:bg-white/15 disabled:opacity-40">
                        {TYPE_META[t].icon}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {sel.status === 'available' && (
              <>
                <ActionButton label="🏋️ Entrenar" cost={TRAIN_CREATURE_COST} resources={s.resources} onClick={() => dispatch({ type: 'trainCreature', creatureId: sel.id })} />
                <div>
                  <div className="mb-2 text-sm font-bold text-white">Asignar a un líder</div>
                  <div className="space-y-1.5">
                    {s.leaders.map((l) => {
                      const size = teamSizeOf(s, l);
                      const full = l.creatureIds.length >= size;
                      const match = l.specialty === sel.type;
                      return (
                        <button
                          key={l.id}
                          disabled={full}
                          onClick={() => dispatch({ type: 'assign', creatureId: sel.id, leaderId: l.id })}
                          className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-left text-sm enabled:hover:bg-white/10 disabled:opacity-40"
                        >
                          <span className="text-white">{TYPE_META[l.specialty].icon} {l.name}</span>
                          <span className="text-xs text-slate-400">{match && <b className="mr-2 text-emerald-400">+20% afín</b>}{l.creatureIds.length}/{size}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
            {sel.status === 'assigned' && (
              <button className="btn btn-ghost w-full" onClick={() => dispatch({ type: 'unassign', creatureId: sel.id })}>↩ Retirar del equipo del líder</button>
            )}
            {sel.status === 'guarding' && (
              <button className="btn btn-ghost w-full" onClick={() => dispatch({ type: 'removeGuard', creatureId: sel.id })}>↩ Retirar del camino (tramo {sel.guardSegment})</button>
            )}
            {sel.status === 'training' && <p className="rounded-lg bg-orange-500/10 p-3 text-center text-sm text-orange-300">Entrenando… volverá a estar disponible en unos ciclos.</p>}
          </div>
        )}
      </Drawer>
    </div>
  );
}
