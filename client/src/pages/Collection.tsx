import { useState } from 'react';
import { CreatureArt } from '../components/art';
import { CreatureCard } from '../components/creature';
import { CreatureDetailBody } from '../components/CreatureDetail';
import { ActionButton, Drawer, ProgressBar, RarityBadge, SectionTitle, TypeBadges } from '../components/ui';
import { typesOf } from '../domain/typechart';
import { CATALOG } from '../data/catalog';
import { BRANCHED } from '../data/kuridex';
import { CREATURE_TYPES, TYPE_META, gymKey } from '../domain/constants';
import { TRAIN_CREATURE_COST, isUnlocked, specialtyBonus, teamSizeOf } from '../domain/formulas';
import type { CreatureStatus, CreatureType } from '../domain/types';
import { ROLES, roleOf } from '../data/roles';
import { zoneOf } from '../data/zones';
import { CATCH, DEX_META, copyPrice, dexState, zoneRequirement } from '../domain/dex';
import type { Go } from '../store/useRoute';
import { useGame } from '../store/GameProvider';

type Tab = { type: CreatureType | 'all'; setType: (t: CreatureType | 'all') => void; pill: (a: boolean) => string };

const TypeFilter = ({ type, setType, pill }: Tab) => (
  <div className="mb-4 flex flex-wrap gap-1.5">
    <button className={pill(type === 'all')} onClick={() => setType('all')}>Todos</button>
    {CREATURE_TYPES.map((t) => <button key={t} className={pill(type === t)} onClick={() => setType(t)}>{TYPE_META[t].icon} {TYPE_META[t].label}</button>)}
  </div>
);

/** Más unidades de lo que ya has capturado. */
function Shop(p: Tab) {
  const { state: s, dispatch } = useGame();
  const list = CATALOG.filter((e) => s.dex.captured.includes(e.no) && (p.type === 'all' || typesOf(e).includes(p.type)));
  return (
    <div>
      <TypeFilter {...p} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {list.map((e) => {
          const price = copyPrice(s, e);
          return (
            <div key={e.id} className="card anim-fade p-3 text-center" style={{ ['--accent' as string]: TYPE_META[e.type].color }}>
              <div className="flex justify-between"><RarityBadge rarity={e.rarity} /><span className="text-[10px] text-slate-500">tienes {s.creatures.filter((c) => c.kuri === e.no).length}</span></div>
              <CreatureArt id={e.id} type={e.type} name={e.name} size={92} className="mx-auto" />
              <div className="font-display text-sm font-extrabold text-white">{e.name}</div>
              <div className="mt-1"><TypeBadges type={e.type} type2={e.type2} /></div>
              <button className="btn mt-2 w-full !py-1.5 text-xs" disabled={s.resources.oro < price} onClick={() => dispatch({ type: 'buyCreature', catalogId: e.id })}>Otra unidad · 🪙 {price}</button>
            </div>
          );
        })}
      </div>
      {list.length === 0 && <p className="py-10 text-center text-slate-500">Aún no has capturado ningún Kurimon de este tipo.</p>}
    </div>
  );
}

function Dex({ go, ...p }: Tab & { go: Go }) {
  const { state: s } = useGame();
  const [openNo, setOpenNo] = useState<number | null>(null);
  const list = CATALOG.filter((e) => p.type === 'all' || typesOf(e).includes(p.type));
  const open = CATALOG.find((e) => e.no === openNo) ?? null;
  const known = (no: number) => { const st = dexState(s, no); return st === 'descubierto' || st === 'capturado'; };
  const filter = (no: number) => { const st = dexState(s, no); return st === 'capturado' ? undefined : st === 'descubierto' ? 'grayscale(1)' : `brightness(0) invert(${st === 'zona' ? 0.35 : 0.15})`; };
  return (
    <div>
      <div className="mb-3">
        <ProgressBar value={s.dex.captured.length} max={CATALOG.length} color="#4ade80" label={<><span>Capturados {s.dex.captured.length} de {CATALOG.length}</span><span>Descubiertos {s.dex.discovered.length}</span></>} />
      </div>
      <TypeFilter {...p} />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
        {list.map((e) => {
          const st = dexState(s, e.no);
          return (
            <button key={e.id} onClick={() => setOpenNo(e.no)} className="card card-hover p-2 text-center" style={{ ['--accent' as string]: DEX_META[st].color }}>
              <span className="block" style={{ filter: filter(e.no) }}><CreatureArt id={e.id} type={e.type} name={e.name} size={72} className="mx-auto" bare /></span>
              <div className="mt-1 text-[10px] text-slate-500">#{String(e.no).padStart(3, '0')}</div>
              <div className="truncate text-xs font-bold text-white">{known(e.no) ? e.name : '???'}</div>
              <div className="text-[9px]" style={{ color: DEX_META[st].color }}>{DEX_META[st].label}</div>
            </button>
          );
        })}
      </div>
      <Drawer open={!!open} onClose={() => setOpenNo(null)} accent={open ? DEX_META[dexState(s, open.no)].color : undefined}>
        {open && (() => {
          const st = dexState(s, open.no);
          const z = zoneOf(open.no);
          const role = ROLES[roleOf(open.no, open.stats)];
          return (
            <div className="space-y-4 text-center">
              <span className="block" style={{ filter: filter(open.no) }}><CreatureArt id={open.id} type={open.type} name={open.name} size={200} className="mx-auto" bare /></span>
              <div>
                <div className="text-xs text-slate-500">Kuridex #{String(open.no).padStart(3, '0')}</div>
                <h2 className="font-display text-2xl font-extrabold text-white">{known(open.no) ? open.name : '???'}</h2>
                <div className="text-xs font-bold" style={{ color: DEX_META[st].color }}>{DEX_META[st].label}</div>
              </div>
              {st === 'desconocido' ? (
                <p className="text-sm text-slate-400">Vive en una zona que aún no has abierto. {zoneRequirement(z)}.</p>
              ) : (
                <>
                  <div className="rounded-lg bg-black/25 p-3 text-sm text-slate-300">
                    {z.icon} Aparece en <b className="text-white">{z.name}</b> · nivel recomendado {z.level}
                    <div className="mt-1 text-xs text-slate-400">Captura base: {Math.round(CATCH[open.rarity] * 100)}%</div>
                    <button className="btn mt-2 w-full" onClick={() => go('mapa', z.id)}>🧭 Ir a la zona</button>
                  </div>
                  {known(open.no) && (
                    <>
                      <div className="flex justify-center gap-2"><TypeBadges type={open.type} type2={open.type2} /><RarityBadge rarity={open.rarity} /></div>
                      <div className="text-xs text-slate-300"><b>{role.icon} {role.label}</b> · {role.effect}</div>
                      <div className="grid grid-cols-3 gap-2 text-xs text-slate-300">
                        <span>❤️ PS {open.stats.hp}</span><span>⚔️ Ata {open.stats.atk}</span><span>🛡️ Def {open.stats.def}</span>
                        <span>💨 Vel {open.stats.spd}</span><span>🔮 At. esp {open.stats.sat}</span><span>🌀 Def. esp {open.stats.sdf}</span>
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
                                  <span className="block" style={{ filter: filter(no) }}><CreatureArt id={f.id} type={f.type} name={f.name} size={64} bare /></span>
                                  <div className="text-[10px] text-slate-400">{known(no) ? f.name : '???'}</div>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          );
        })()}
      </Drawer>
    </div>
  );
}

export function Collection({ go }: { go: Go }) {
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
      <SectionTitle icon="📖" title="Kuridex" subtitle={tab === 'mine' ? `Tienes ${s.creatures.length} Kurimons. Selecciona uno para ver sus estadísticas, entrenarlo o asignarlo a un gimnasio.` : 'Los Kurimons se consiguen explorando. Aquí ves dónde está cada uno y sacas más unidades de los capturados.'} />
      <div className="mb-4 flex gap-2">
        <button className={pill(tab === 'dex')} onClick={() => setTab('dex')}>📖 Los 151</button>
        <button className={pill(tab === 'mine')} onClick={() => setTab('mine')}>🐾 Mis Kurimons</button>
        <button className={pill(tab === 'shop')} onClick={() => setTab('shop')}>🥚 Más unidades</button>
      </div>
      {tab === 'shop' && <Shop type={type} setType={setType} pill={pill} />}
      {tab === 'dex' && <Dex type={type} setType={setType} pill={pill} go={go} />}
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
                          <span className="text-xs text-slate-400">{match && <b className="mr-2 text-emerald-400">+{Math.round(specialtyBonus(l) * 100)}% afín</b>}{l.creatureIds.length}/{size}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
            {sel.status === 'assigned' && (
              <button className="btn btn-ghost w-full" disabled={!s.leaders.some((l) => l.id === sel.leaderId && isUnlocked(s, gymKey(l.gymId, 'kurimons')))} onClick={() => dispatch({ type: 'unassign', creatureId: sel.id })}>↩ Retirar del equipo del líder</button>
            )}
            {sel.status === 'guarding' && (
              <button className="btn btn-ghost w-full" disabled={!isUnlocked(s, 'camino')} onClick={() => dispatch({ type: 'removeGuard', creatureId: sel.id })}>↩ Retirar del camino (tramo {sel.guardSegment})</button>
            )}
            {sel.status === 'training' && <p className="rounded-lg bg-orange-500/10 p-3 text-center text-sm text-orange-300">Entrenando… volverá a estar disponible en unos ciclos.</p>}
          </CreatureDetailBody>
        )}
      </Drawer>
    </div>
  );
}
