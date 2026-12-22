import { useEffect, useState } from 'react';
import { CreatureArt, Portrait } from '../components/art';
import { fortDefenses, fortRequiredLevel } from '../domain/forts';
import { gymOpen, gymVisitorsNeeded, visitorsOf } from '../domain/gyms';
import { TeamSlots } from '../components/creature';
import { BattleReportView } from '../components/BattleReportView';
import { CreatureDetailBody, CreaturePicker } from '../components/CreatureDetail';
import { EliteSection } from '../components/EliteSection';
import { LeaderPanel } from '../components/LeaderPanel';
import { SlotPicker } from '../components/SlotPicker';
import { ActionButton, CostLabel, Drawer, LevelChip, LockNote, ProgressBar, SectionTitle, Stat, TypeBadge } from '../components/ui';
import { CREATURE_TYPES, GYM_PERKS, MAX_FORTIFICATION, MAX_TEAM_SIZE, TYPE_META, gymKey, gymMaxLevel } from '../domain/constants';
import type { GymPerk } from '../domain/constants';
import { UnlockCard } from '../components/UnlockCard';
import {
  GYM_STATUS_META,
  fortAtMax,
  gymAtMax,
  gymDefense,
  gymDifficulty,
  gymFortifyCost,
  leaderCreatures,
  creaturePower,
  gymQuality,
  gymStatus,
  isUnlocked,
  lockText,
  gymTypeChangeCost,
  teamExpandCost,
  typeAdvantage,
  gymUpgradeCost,
} from '../domain/formulas';
import { useGame } from '../store/GameProvider';
import type { Go } from '../store/useRoute';

export function Gyms({ go, openId }: { go: Go; openId: string | null }) {
  const { state: s, dispatch } = useGame();
  const [selectedId, setSelectedId] = useState<string | null>(openId);
  // Llegar desde el mapa con un gimnasio concreto abre su ficha.
  useEffect(() => {
    if (openId) setSelectedId(openId);
  }, [openId]);
  const closeGym = () => {
    setSelectedId(null);
    if (openId) go('gimnasios');
  };
  // Elegir criatura para un hueco libre (add) o para relevar a un miembro (swap).
  const [picker, setPicker] = useState<{ mode: 'add' } | { mode: 'swap'; outId: string } | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const sel = s.gyms.find((g) => g.id === selectedId) ?? null;
  const selLeader = sel ? s.leaders.find((l) => l.id === sel.leaderId) ?? null : null;
  const member = s.creatures.find((c) => c.id === memberId) ?? null;

  return (
    <div>
      <SectionTitle icon="🏟️" title="Gimnasios" subtitle="Aquí controlas todo: cada gimnasio con su líder, sus Kurimons y sus mejoras, y más abajo el Alto Mando y el Campeón. Pulsa uno para entrar." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {s.gyms.map((g) => {
          const color = TYPE_META[g.type].color;
          const leader = s.leaders.find((l) => l.id === g.leaderId)!;
          const st = GYM_STATUS_META[gymStatus(s, g)];
          const power = gymDefense(s, g);
          const isOpen = gymOpen(s, g.number);
          return (
            <div key={g.id} onClick={() => setSelectedId(g.id)} className="card card-hover anim-fade overflow-hidden" style={{ ['--accent' as string]: color }}>
              <div className="relative p-4 pb-3" style={{ background: `linear-gradient(135deg, ${color}33, transparent)` }}>
                <div className="absolute right-3 top-2 text-5xl opacity-20">{TYPE_META[g.type].icon}</div>
                <div className="text-[11px] font-bold uppercase tracking-widest" style={{ color }}>Gimnasio {g.number}</div>
                <div className="font-display text-lg font-extrabold text-white">{g.name}</div>
                <div className="mt-1 flex items-center gap-2"><TypeBadge type={g.type} /><LevelChip level={g.level} color={color} /></div>
                {g.fortification > 0 && <div className="mt-1 text-xs" title={`${g.fortification} combates extra antes del líder`}>{'🧱'.repeat(g.fortification)}</div>}
                {!isOpen && <div className="mt-1 text-[11px] font-bold text-slate-300">🔒 Se abre al atender {gymVisitorsNeeded(g.number)} aspirantes ({visitorsOf(s)}/{gymVisitorsNeeded(g.number)})</div>}
              </div>
              <div className="space-y-3 p-4 pt-3">
                <div className="flex items-center gap-2">
                  <Portrait look={leader.look} color={color} size={36} />
                  <div className="text-xs"><div className="font-bold text-white">{leader.name}</div><div className="text-slate-500">Líder · Nv. {leader.level}</div></div>
                </div>
                <TeamSlots s={s} leader={leader} compact />
                <div className="flex justify-between text-xs">
                  <span style={{ color: st.color }}>● {st.label}</span>
                  <span className="text-slate-300">⚔️ <b>{power}</b></span>
                </div>
                <ProgressBar value={gymDifficulty(power)} max={10} color={color} label={`Dificultad ${gymDifficulty(power)}/10`} height={6} />
              </div>
            </div>
          );
        })}
      </div>

      <EliteSection />

      <Drawer open={!!sel} onClose={closeGym} accent={sel ? TYPE_META[sel.type].color : undefined}>
        {sel && (() => {
          const color = TYPE_META[sel.type].color;
          const leader = s.leaders.find((l) => l.id === sel.leaderId)!;
          return (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest" style={{ color }}>Gimnasio {sel.number}</div>
                <h2 className="font-display text-2xl font-extrabold text-white">{sel.name}</h2>
                <div className="mt-1 flex gap-2"><TypeBadge type={sel.type} /><LevelChip level={sel.level} color={color} /></div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Stat icon="⚔️" label="Defensa" value={gymDefense(s, sel)} />
                <Stat icon="💪" label="Fuerza equipo" value={leaderCreatures(s, leader).reduce((a, c) => a + creaturePower(c), 0)} />
                <Stat icon="🧱" label="Fortif." value={`${sel.fortification}/${MAX_FORTIFICATION}`} />
                <Stat icon="🛡️" label="Defensas" value={sel.defensesWon} />
                <Stat icon="💥" label="Brechas" value={sel.breaches} />
                <Stat icon="👥" label="Calidad equipo" value={`x${gymQuality(s, sel).toFixed(2)}`} />
              </div>
              {!gymOpen(s, sel.number) && (
                <LockNote text={`Aún no gestionas este gimnasio. Se abre cuando tu Liga haya atendido ${gymVisitorsNeeded(sel.number)} aspirantes (te superen o se rindan): llevas ${visitorsOf(s)}.`} />
              )}
              <div className="card p-3">
                <div className="font-display text-sm font-extrabold text-white">🧱 Lo que debe superar el aspirante</div>
                <ol className="mt-2 space-y-1.5">
                  {fortDefenses(sel).map((d) => (
                    <li key={d.index} className="flex items-center gap-2 rounded-lg bg-black/25 p-2 text-xs">
                      <b className="w-4 text-slate-500">{d.index}</b>
                      <span className="flex-1 text-white">{d.name} <span className="text-slate-500">· Nv. {d.level}</span></span>
                      {d.team.map((e) => <CreatureArt key={e.id} id={e.id} type={e.type} name={e.name} size={32} />)}
                    </li>
                  ))}
                  <li className="flex items-center gap-2 rounded-lg bg-violet-500/15 p-2 text-xs">
                    <b className="w-4 text-slate-500">{sel.fortification + 1}</b><span className="flex-1 font-bold text-white">👤 {leader.name}, el líder</span>
                  </li>
                </ol>
              </div>
              <div className="card p-3">
                <div className="font-display text-sm font-extrabold text-white">💎 Abrir con gemas</div>
                <p className="mb-2 text-[11px] text-slate-500">Elige qué quieres poder hacer en este gimnasio. Tienes <b className="text-cyan-300">💎 {s.resources.gemas}</b>.</p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(GYM_PERKS) as GymPerk[]).map((p) => <UnlockCard key={p} unlockKey={gymKey(sel.id, p)} {...GYM_PERKS[p]} />)}
                </div>
                <div className="mt-2">
                <ActionButton label={`Ampliar equipo (${sel.teamSize}/${MAX_TEAM_SIZE} huecos)`} cost={teamExpandCost(sel)} resources={s.resources} maxed={sel.teamSize >= MAX_TEAM_SIZE} onClick={() => dispatch({ type: 'expandGymTeam', gymId: sel.id })} />
                </div>
              </div>
              <LeaderPanel leader={leader} />
              <div className="card p-3">
                <div className="mb-1 text-xs font-bold text-slate-400">Equipo defensivo</div>
                <TeamSlots s={s} leader={leader} onRemove={isUnlocked(s, gymKey(sel.id, 'kurimons')) ? (id) => dispatch({ type: 'unassign', creatureId: id }) : undefined} onAdd={() => setPicker({ mode: 'add' })} onSelect={(id) => setMemberId(id)} />
                {!isUnlocked(s, gymKey(sel.id, 'kurimons')) && <div className="mt-2"><LockNote text={`Cambiar Kurimons: ${lockText(s, gymKey(sel.id, 'kurimons'))}`} /></div>}
                <p className="mt-1 text-[10px] text-slate-500">Pulsa un hueco libre para añadir un Kurimon, o un Kurimon para cambiarlo o editar sus ataques.</p>
              </div>
              {(() => {
                const last = s.battles.find((b) => b.kind === 'gym' && b.place === sel.name);
                return last ? (
                  <div>
                    <div className="mb-1 text-xs font-bold text-slate-300">Último combate en este gimnasio</div>
                    <BattleReportView r={last} />
                  </div>
                ) : null;
              })()}
              <div className="grid grid-cols-2 gap-2">
                <ActionButton label={`Nivel ${sel.level} → ${sel.level + 1}`} cost={gymUpgradeCost(sel)} resources={s.resources} maxed={gymAtMax(sel)} lock={lockText(s, gymKey(sel.id, 'nivel'))} onClick={() => dispatch({ type: 'upgradeGym', gymId: sel.id })} />
                <ActionButton label={`Fortificar (${sel.fortification}/${MAX_FORTIFICATION})`} cost={gymFortifyCost(sel)} resources={s.resources} maxed={fortAtMax(sel)} lock={lockText(s, gymKey(sel.id, 'nivel')) ?? (!fortAtMax(sel) && sel.level < fortRequiredLevel(sel, sel.fortification + 1) ? `Necesita el gimnasio a nivel ${fortRequiredLevel(sel, sel.fortification + 1)}` : null)} variant="gold" onClick={() => dispatch({ type: 'fortifyGym', gymId: sel.id })} />
              </div>
              <ProgressBar value={sel.level} max={gymMaxLevel(sel.number)} color={color} label={`Nivel ${sel.level}/${gymMaxLevel(sel.number)}`} />
              <div className="card space-y-3 p-3">
                <div>
                  <div className="font-display text-sm font-extrabold text-white">🧠 Estrategia de este gimnasio</div>
                  <p className="text-[11px] text-slate-500">Cambia lo que el aspirante espera. Si su equipo ya no encaja, tendrá que parar a reorganizarlo.</p>
                </div>
                <div>
                  <div className="mb-1 text-xs font-bold text-slate-300">Reconvertir a otro tipo</div>
                  {!isUnlocked(s, gymKey(sel.id, 'tipo')) && <LockNote text={lockText(s, gymKey(sel.id, 'tipo')) ?? ''} />}
                  <div className="flex flex-wrap gap-1">
                    {CREATURE_TYPES.filter((t) => t !== sel.type).map((t) => (
                      <button key={t} title={TYPE_META[t].label} disabled={!isUnlocked(s, gymKey(sel.id, 'tipo')) || (gymTypeChangeCost(sel).oro ?? 0) > s.resources.oro} onClick={() => dispatch({ type: 'changeGymType', gymId: sel.id, newType: t })} className="rounded-lg px-2 py-1 text-[11px] font-bold enabled:hover:brightness-125 disabled:opacity-35" style={{ background: `${TYPE_META[t].color}22`, color: TYPE_META[t].color, border: `1px solid ${TYPE_META[t].color}55` }}>
                        {TYPE_META[t].icon} {TYPE_META[t].label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">Coste de cambiar: <CostLabel cost={gymTypeChangeCost(sel)} resources={s.resources} /></div>
                </div>
                <div>
                  <div className="mb-1 text-xs font-bold text-slate-300">Aspirantes frente a este gimnasio</div>
                  {s.challengers.map((c) => {
                    const here = { ...c, stage: sel.number - 1, crossed: sel.number - 1 };
                    const adv = typeAdvantage(s, here);
                    return (
                      <div key={c.id} className="flex items-center justify-between py-0.5 text-xs">
                        <span className="text-slate-300">{c.name}</span>
                        <span className="flex gap-1">{c.team.map((m, i) => <span key={i} title={[m.type, m.type2].filter(Boolean).map((t) => TYPE_META[t!].label).join(' / ')}>{TYPE_META[m.type].icon}{m.type2 ? TYPE_META[m.type2].icon : ''}</span>)}</span>
                        <b style={{ color: adv > 1.15 ? '#4ade80' : adv < 0.9 ? '#f87171' : '#cbd5e1' }}>x{adv.toFixed(1)}</b>
                      </div>
                    );
                  })}
                  <p className="mt-1 text-[10px] text-slate-600">Verde: los tipos te favorecen. Rojo: el aspirante te ataca con ventaja.</p>
                </div>
              </div>
            </div>
          );
        })()}
      </Drawer>

      <Drawer open={!!member} onClose={() => setMemberId(null)} accent={member ? TYPE_META[member.type].color : undefined}>
        {member && member.status === 'assigned' && (
          <CreatureDetailBody c={member} s={s} dispatch={dispatch}>
            {!!sel && isUnlocked(s, gymKey(sel.id, 'kurimons')) ? (
              <>
                <button className="btn w-full" onClick={() => setPicker({ mode: 'swap', outId: member.id })}>🔁 Cambiar por otro Kurimon</button>
                <button className="btn btn-ghost w-full" onClick={() => { dispatch({ type: 'unassign', creatureId: member.id }); setMemberId(null); }}>↩ Quitar del equipo</button>
              </>
            ) : (
              <LockNote text={`Cambiar Kurimons: se abre en el gimnasio con 💎`} />
            )}
          </CreatureDetailBody>
        )}
      </Drawer>

      <Drawer open={!!picker && !!selLeader} onClose={() => setPicker(null)} accent={sel ? TYPE_META[sel.type].color : undefined}>
        {picker && selLeader && sel && (
          <div>
            <h2 className="font-display text-xl font-extrabold text-white">{picker.mode === 'add' ? `Añadir a ${sel.name}` : 'Elegir el relevo'}</h2>
            <p className="mb-3 text-sm text-slate-400">Equipo de {selLeader.name}: {selLeader.creatureIds.length}/{sel.teamSize} huecos.</p>
            {picker.mode === 'add' ? (
              <SlotPicker leader={selLeader} onFull={() => setPicker(null)} />
            ) : (
              <CreaturePicker
                s={s}
                leader={selLeader}
                onPick={(c) => {
                  dispatch({ type: 'swapCreature', outId: picker.outId, inId: c.id });
                  setPicker(null);
                  setMemberId(null);
                }}
              />
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
