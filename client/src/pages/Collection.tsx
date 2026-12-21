import { useState } from 'react';
import { CreatureArt } from '../components/art';
import { CreatureCard } from '../components/creature';
import { CreatureDetailBody } from '../components/CreatureDetail';
import { ActionButton, Drawer, LockNote, RarityBadge, SectionTitle, TypeBadges } from '../components/ui';
import { typesOf } from '../domain/typechart';
import { CATALOG } from '../data/catalog';
import { BRANCHED } from '../data/kuridex';
import { CREATURE_TYPES, TYPE_META } from '../domain/constants';
import { TRAIN_CREATURE_COST, isUnlocked, lockText, specialtyBonus, teamSizeOf } from '../domain/formulas';
import type { CreatureStatus, CreatureType } from '../domain/types';
import { useGame } from '../store/GameProvider';

function Shop({ type, setType, pill }: { type: CreatureType | 'all'; setType: (t: CreatureType | 'all') => void; pill: (a: boolean) => string }) {
  const { state: s, dispatch } = useGame();
  const lock = lockText(s, 'buyCreatures');
  const list = CATALOG.filter((e) => type === 'all' || typesOf(e).includes(type));
  return (
    <div>
      {lock && <div className="mb-3"><LockNote text={`Tienda: ${lock}`} /></div>}
      <div className="mb-4 flex flex-wrap gap-1.5">
        <button className={pill(type === 'all')} onClick={() => setType('all')}>Todos</button>
        {CREATURE_TYPES.map((t) => (
          <button key={t} className={pill(type === t)} onClick={() => setType(t)}>{TYPE_META[t].icon} {TYPE_META[t].label}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {list.map((e) => {
          const color = TYPE_META[e.type].color;
          const afford = s.resources.gemas >= e.price;
          return (
            <div key={e.id} className="card anim-fade p-3 text-center" style={{ ['--accent' as string]: color }}>
              <div className="flex justify-between"><RarityBadge rarity={e.rarity} /><span className="text-[10px] text-slate-500">Nv. 5</span></div>
              <CreatureArt id={e.id} type={e.type} name={e.name} size={92} className="mx-auto anim-float" />
              <div className="font-display text-sm font-extrabold text-white">{e.name}</div>
              <div className="mt-1"><TypeBadges type={e.type} type2={e.type2} /></div>
              <div className="mt-1 grid grid-cols-4 gap-1 text-[10px] text-slate-400">
                <span title="Vida">❤️{e.stats.hp}</span><span title="Ataque">⚔️{e.stats.atk}</span><span title="Defensa">🛡️{e.stats.def}</span><span title="Velocidad">💨{e.stats.spd}</span>
              </div>
              <button className="btn mt-2 w-full !py-1.5 text-xs" disabled={!!lock || !afford} onClick={() => dispatch({ type: 'buyCreature', catalogId: e.id })}>
                {lock ? '🔒 Bloqueado' : `Comprar · 💎 ${e.price}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Dex({ type, setType, pill }: { type: CreatureType | 'all'; setType: (t: CreatureType | 'all') => void; pill: (a: boolean) => string }) {
  const { state: s, dispatch } = useGame();
  const [openNo, setOpenNo] = useState<number | null>(null);
  const owned = new Set(s.creatures.map((c) => c.name));
  const list = CATALOG.filter((e) => type === 'all' || typesOf(e).includes(type));
  const open = CATALOG.find((e) => e.no === openNo) ?? null;
  const have = CATALOG.filter((e) => owned.has(e.name)).length;
  const lock = lockText(s, 'buyCreatures');
  return (
    <div>
      <p className="mb-3 text-sm text-slate-400">Los Kurimons de Joan y Kurixiva: tienes <b className="text-white">{have}</b> de {CATALOG.length}. Los que aún no tienes salen en gris; pulsa uno para ver su familia y comprarlo.</p>
      <div className="mb-4 flex flex-wrap gap-1.5">
        <button className={pill(type === 'all')} onClick={() => setType('all')}>Todos</button>
        {CREATURE_TYPES.map((t) => <button key={t} className={pill(type === t)} onClick={() => setType(t)}>{TYPE_META[t].icon} {TYPE_META[t].label}</button>)}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
        {list.map((e) => (
          <button key={e.id} onClick={() => setOpenNo(e.no)} className="card card-hover p-2 text-center" style={{ ['--accent' as string]: TYPE_META[e.type].color, filter: owned.has(e.name) ? undefined : 'grayscale(1) opacity(.55)' }}>
            <CreatureArt id={e.id} type={e.type} name={e.name} size={72} className="mx-auto" />
            <div className="mt-1 text-[10px] text-slate-500">#{String(e.no).padStart(3, '0')}</div>
            <div className="truncate text-xs font-bold text-white">{e.name}</div>
            <RarityBadge rarity={e.rarity} />
          </button>
        ))}
      </div>
      <Drawer open={!!open} onClose={() => setOpenNo(null)} accent={open ? TYPE_META[open.type].color : undefined}>
        {open && (
          <div className="space-y-4 text-center">
            <CreatureArt id={open.id} type={open.type} name={open.name} size={200} className="mx-auto" />
            <div>
              <div className="text-xs text-slate-500">Kuridex #{String(open.no).padStart(3, '0')}</div>
              <h2 className="font-display text-2xl font-extrabold text-white">{open.name}</h2>
              <div className="mt-1 flex justify-center gap-2"><TypeBadges type={open.type} type2={open.type2} /><RarityBadge rarity={open.rarity} /></div>
            </div>
            <div className="grid grid-cols-4 gap-2 text-xs text-slate-300">
              <span>❤️ {open.stats.hp}</span><span>⚔️ {open.stats.atk}</span><span>🛡️ {open.stats.def}</span><span>💨 {open.stats.spd}</span>
            </div>
            <div>
              <div className="mb-1 text-xs font-bold text-slate-300">Familia evolutiva</div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {open.family.map((no, i) => {
                  const f = CATALOG.find((x) => x.no === no)!;
                  return (
                    <div key={no} className="flex items-center gap-2">
                      {i > 0 && <span className="text-slate-500">{BRANCHED.includes(no) && i > 1 ? '/' : '→'}</span>}
                      <button onClick={() => setOpenNo(no)} className={`rounded-lg p-1 ${no === open.no ? 'ring-2 ring-violet-400' : ''}`}>
                        <CreatureArt id={f.id} type={f.type} name={f.name} size={64} />
                        <div className="text-[10px] text-slate-400">{f.name}</div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            <button className="btn w-full" disabled={!!lock || s.resources.gemas < open.price} onClick={() => dispatch({ type: 'buyCreature', catalogId: open.id })}>
              {lock ? '🔒 Tienda bloqueada' : `Comprar · 💎 ${open.price}`}
            </button>
            {lock && <LockNote text={lock} />}
          </div>
        )}
      </Drawer>
    </div>
  );
}

export function Collection() {
  const { state: s, dispatch } = useGame();
  const [type, setType] = useState<CreatureType | 'all'>('all');
  const [status, setStatus] = useState<CreatureStatus | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<'mine' | 'shop' | 'dex'>('dex');

  const list = s.creatures.filter((c) => (type === 'all' || typesOf(c).includes(type)) && (status === 'all' || c.status === status));
  const sel = s.creatures.find((c) => c.id === selectedId) ?? null;
  const pill = (active: boolean) => `rounded-full px-3 py-1 text-xs font-bold transition ${active ? 'bg-violet-500 text-white' : 'bg-white/5 text-slate-400 hover:text-white'}`;

  return (
    <div>
      <SectionTitle icon="📖" title="Kuridex" subtitle={tab === 'mine' ? `Tienes ${s.creatures.length} Kurimons. Selecciona uno para ver sus estadísticas, entrenarlo o asignarlo a un gimnasio.` : 'Compra con gemas los Kurimons que quieras y dáselos al gimnasio o al camino que prefieras.'} />
      <div className="mb-4 flex gap-2">
        <button className={pill(tab === 'dex')} onClick={() => setTab('dex')}>📖 Los 151</button>
        <button className={pill(tab === 'mine')} onClick={() => setTab('mine')}>🐾 Mis Kurimons</button>
        <button className={pill(tab === 'shop')} onClick={() => setTab('shop')}>🛒 Tienda</button>
      </div>
      {tab === 'shop' && <Shop type={type} setType={setType} pill={pill} />}
      {tab === 'dex' && <Dex type={type} setType={setType} pill={pill} />}
      {tab === 'mine' && (<>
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
      {list.length === 0 && <p className="py-10 text-center text-slate-500">Ningún Kurimon coincide con el filtro.</p>}

      </>)}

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
