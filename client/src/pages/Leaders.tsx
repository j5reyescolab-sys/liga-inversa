import { useState } from 'react';
import { Portrait, CreatureArt } from '../components/art';
import { TeamSlots } from '../components/creature';
import { ActionButton, Drawer, LevelChip, ProgressBar, SectionTitle, TypeBadge } from '../components/ui';
import { LEADER_STAT_META, MAX_LEADER_LEVEL, MAX_LEADER_STAT, TYPE_META } from '../domain/constants';
import { isUnlocked, lockText, disadvantageFloor, specialtyBonus, typeWeight, teamSizeOf, leaderAtMax, leaderBasePower, leaderDefense, leaderStatCost, leaderUpgradeCost, leaderXpToNext, statAtMax, creaturePower } from '../domain/formulas';
import type { LeaderStatKey } from '../domain/types';
import { useGame } from '../store/GameProvider';

export function Leaders() {
  const { state: s, dispatch } = useGame();
  const [pickFor, setPickFor] = useState<string | null>(null);
  const pickLeader = s.leaders.find((l) => l.id === pickFor) ?? null;
  const available = s.creatures.filter((c) => c.status === 'available');

  return (
    <div>
      <SectionTitle icon="🎖️" title="Líderes de gimnasio" subtitle="El nivel del líder da fuerza base (y sube solo al defender). Sus tres atributos hacen cosas distintas: Estrategia hace que los tipos te favorezcan más, Resistencia suaviza las desventajas de tipos y Carisma potencia a las criaturas de su propio tipo." />
      <div className="grid gap-4 lg:grid-cols-2">
        {s.leaders.map((l) => {
          const color = TYPE_META[l.specialty].color;
          const gym = s.gyms.find((g) => g.id === l.gymId)!;
          return (
            <div key={l.id} className="card anim-fade overflow-hidden" style={{ ['--accent' as string]: color }}>
              <div className="flex gap-4 p-4" style={{ background: `linear-gradient(120deg, ${color}25, transparent 60%)` }}>
                <Portrait look={l.look} color={color} size={88} className="shrink-0 rounded-2xl shadow-lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-extrabold text-white">{l.name}</h3>
                    <LevelChip level={l.level} color={color} />
                  </div>
                  <div className="text-xs text-slate-400">{l.title} · {gym.name}</div>
                  <div className="mt-1"><TypeBadge type={l.specialty} /></div>
                  <div className="mt-2">
                    <ProgressBar value={l.xp} max={leaderXpToNext(l.level)} color={color} height={6} label={<><span>XP</span><span>{l.xp}/{leaderXpToNext(l.level)}</span></>} />
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase text-slate-500">Poder defensivo</div>
                  <div className="text-2xl font-extrabold text-amber-300">{leaderDefense(s, l)}</div>
                  <div className="text-[10px] text-slate-500">base {leaderBasePower(l)}</div>
                </div>
              </div>
              <div className="space-y-3 p-4 pt-2">
                <TeamSlots s={s} leader={l} onRemove={isUnlocked(s, 'teamEdit') ? (id) => dispatch({ type: 'unassign', creatureId: id }) : undefined} onAdd={isUnlocked(s, 'teamEdit') ? () => setPickFor(l.id) : undefined} />
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(LEADER_STAT_META) as LeaderStatKey[]).map((k) => (
                    <div key={k} className="rounded-xl bg-black/25 p-2" title={LEADER_STAT_META[k].hint}>
                      <div className="flex justify-between text-[11px] text-slate-300"><span>{LEADER_STAT_META[k].icon} {LEADER_STAT_META[k].label}</span><b>{l.stats[k]}</b></div>
                      <ProgressBar value={l.stats[k]} max={MAX_LEADER_STAT} color={color} height={4} />
                      <div className="mt-1 text-[10px] leading-tight text-slate-400">
                        {k === 'estrategia' && `Tipos pesan ${Math.round(typeWeight(l) * 100)}% a tu favor`}
                        {k === 'resistencia' && `Desventaja de tipos: mín. ×${disadvantageFloor(l).toFixed(2)}`}
                        {k === 'carisma' && `Criaturas de ${TYPE_META[l.specialty].label}: +${Math.round(specialtyBonus(l) * 100)}%`}
                      </div>
                      <button
                        className="btn btn-ghost mt-1.5 w-full !px-1 !py-1 text-[11px]"
                        disabled={!isUnlocked(s, 'leaderStats') || statAtMax(l, k) || (leaderStatCost(l, k).gemas ?? 0) > s.resources.gemas}
                        onClick={() => dispatch({ type: 'trainLeaderStat', leaderId: l.id, stat: k })}
                      >
                        {isUnlocked(s, 'leaderStats') ? `+2 · 💎 ${leaderStatCost(l, k).gemas}` : '🔒'}
                      </button>
                    </div>
                  ))}
                </div>
                <ActionButton label={`Subir a nivel ${l.level + 1}`} cost={leaderUpgradeCost(l)} resources={s.resources} maxed={leaderAtMax(l)} lock={lockText(s, 'leaderLevel')} variant="gold" onClick={() => dispatch({ type: 'upgradeLeader', leaderId: l.id })} />
                <div className="text-center text-[10px] text-slate-600">Nivel máx. {MAX_LEADER_LEVEL}</div>
              </div>
            </div>
          );
        })}
      </div>

      <Drawer open={!!pickLeader} onClose={() => setPickFor(null)} accent={pickLeader ? TYPE_META[pickLeader.specialty].color : undefined}>
        {pickLeader && (
          <div>
            <h2 className="font-display text-xl font-extrabold text-white">Asignar a {pickLeader.name}</h2>
            <p className="mb-3 text-sm text-slate-400">Criaturas disponibles ({available.length}). Las de tipo {TYPE_META[pickLeader.specialty].label} dan +{Math.round(specialtyBonus(pickLeader) * 100)}% con este líder.</p>
            <div className="space-y-2">
              {available.map((c) => (
                <button
                  key={c.id}
                  onClick={() => { dispatch({ type: 'assign', creatureId: c.id, leaderId: pickLeader.id }); if (pickLeader.creatureIds.length + 1 >= teamSizeOf(s, pickLeader)) setPickFor(null); }}
                  className="card card-hover flex w-full items-center gap-3 p-2 text-left"
                  style={{ ['--accent' as string]: TYPE_META[c.type].color }}
                >
                  <CreatureArt id={c.id} type={c.type} size={48} />
                  <div className="flex-1"><div className="font-bold text-white">{c.name}</div><div className="text-xs text-slate-400">Nv. {c.level} · Poder {creaturePower(c)}</div></div>
                  <TypeBadge type={c.type} />
                </button>
              ))}
              {available.length === 0 && <p className="text-sm text-slate-500">No quedan criaturas libres. Retira alguna de otro equipo.</p>}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
