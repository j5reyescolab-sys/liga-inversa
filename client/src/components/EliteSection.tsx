import { useState } from 'react';
import { CreatureArt, Portrait } from './art';
import { Avatar } from './Avatar';
import { UnlockCard } from './UnlockCard';
import { GLOBAL_PERKS } from '../domain/constants';
import { ActionButton, Drawer, LevelChip, LockNote, TypeBadge } from './ui';
import { CREATURE_TYPES, TYPE_META } from '../domain/constants';
import { eliteLevelFor, eliteMaxLevel, eliteTypeChangeCost, eliteUpgradeCost, elitePower, isUnlocked, lockText } from '../domain/formulas';
import type { EliteTeamMember } from '../domain/types';
import { useGame } from '../store/GameProvider';

function TeamRow({ team, prefix }: { team: EliteTeamMember[]; prefix: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {team.map((m, i) => (
        <div key={`${m.name}${i}`} className="flex w-[88px] flex-col items-center rounded-xl bg-black/25 py-1.5" style={{ border: `1px solid ${TYPE_META[m.type].color}44` }}>
          <CreatureArt id={`${prefix}-${i}-${m.name}`} type={m.type} name={m.name} size={52} />
          <div className="text-center text-[11px] font-bold leading-tight text-white">{m.name}</div>
          <div className="text-[10px] text-slate-400">Nv. {m.level}</div>
        </div>
      ))}
    </div>
  );
}

/** Alto Mando y Campeón: se gestionan desde la pantalla de Gimnasios, como un gimnasio más. */
export function EliteSection() {
  const { state: s, dispatch } = useGame();
  const [openId, setOpenId] = useState<string | null>(null);
  const member = s.elite.find((e) => e.id === openId) ?? null;
  const champOpen = openId === 'champion';

  return (
    <section className="mt-8">
      <h2 className="mb-1 font-display text-xl font-extrabold text-white">👑 Alto Mando y Campeón</h2>
      <p className="mb-3 text-sm text-slate-400">La última parte del camino. Su nivel es el que les compres: los miembros del Alto Mando empiezan entre 60 y 75, y el Campeón en 80 (hasta 90).</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {s.elite.map((e, i) => {
          const color = TYPE_META[e.type].color;
          return (
            <div key={e.id} onClick={() => setOpenId(e.id)} className="card card-hover anim-fade p-3" style={{ ['--accent' as string]: color, background: `linear-gradient(135deg, ${color}22, rgba(14,16,33,.95) 60%)` }}>
              <div className="text-[11px] font-bold uppercase tracking-widest" style={{ color }}>Alto Mando {i + 1}</div>
              <div className="mt-1 flex items-center gap-2">
                <Portrait look={e.look} color={color} size={48} className="shrink-0 rounded-xl" />
                <div className="min-w-0"><div className="truncate font-display text-sm font-extrabold text-white">{e.name}</div><TypeBadge type={e.type} /></div>
              </div>
              <div className="mt-2 flex justify-between text-xs text-slate-300"><LevelChip level={eliteLevelFor(s, e.level)} color={color} /><span>⚔️ {elitePower(eliteLevelFor(s, e.level))}</span></div>
            </div>
          );
        })}
        <div onClick={() => setOpenId('champion')} className="card card-hover anim-fade p-3" style={{ ['--accent' as string]: '#fbbf24', background: 'linear-gradient(135deg, rgba(251,191,36,.25), rgba(14,16,33,.95) 60%)', border: '1px solid rgba(251,191,36,.4)' }}>
          <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">Campeón</div>
          <div className="mt-1 flex items-center gap-2">
            <Avatar cfg={s.player.avatar} size={48} square rounded={12} className="shrink-0" />
            <div className="min-w-0"><div className="truncate font-display text-sm font-extrabold text-white">{s.player.name}</div><div className="text-[11px] text-slate-400">Tú</div></div>
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-300"><LevelChip level={eliteLevelFor(s, s.champion.level)} /><span>⚔️ {elitePower(eliteLevelFor(s, s.champion.level))}</span></div>
        </div>
      </div>

      <div className="mt-3 max-w-xs"><UnlockCard unlockKey="altomando" {...GLOBAL_PERKS.altomando} hint="Subir niveles y cambiar tipos aquí arriba" /></div>

      <Drawer open={!!member || champOpen} onClose={() => setOpenId(null)} accent={member ? TYPE_META[member.type].color : '#fbbf24'}>
        {member && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Portrait look={member.look} color={TYPE_META[member.type].color} size={72} className="shrink-0 rounded-2xl" />
              <div>
                <div className="text-xs font-bold uppercase tracking-widest" style={{ color: TYPE_META[member.type].color }}>{member.title}</div>
                <h2 className="font-display text-xl font-extrabold text-white">{member.name}</h2>
                <div className="mt-1 flex gap-2"><TypeBadge type={member.type} /><LevelChip level={eliteLevelFor(s, member.level)} color={TYPE_META[member.type].color} /></div>
              </div>
            </div>
            <div className="text-sm text-slate-300">Poder <b className="text-amber-300">{elitePower(eliteLevelFor(s, member.level))}</b> <span className="text-xs text-slate-500">· nivel {member.level}/{eliteMaxLevel(member.id)}</span></div>
            <TeamRow team={member.team} prefix={member.id} />
            <ActionButton label={`Subir a nivel ${member.level + 1}`} cost={eliteUpgradeCost(member.level)} resources={s.resources} maxed={member.level >= eliteMaxLevel(member.id)} lock={lockText(s, 'altomando')} variant="gold" onClick={() => dispatch({ type: 'upgradeElite', id: member.id })} />
            <div>
              <div className="mb-1 text-xs font-bold text-slate-300">Cambiar de tipo · 🪙 {eliteTypeChangeCost(member.level).oro}</div>
              {!isUnlocked(s, 'altomando') && <LockNote text={lockText(s, 'altomando') ?? ''} />}
              <div className="flex flex-wrap gap-1">
                {CREATURE_TYPES.filter((t) => t !== member.type).map((t) => (
                  <button key={t} title={TYPE_META[t].label} disabled={!isUnlocked(s, 'altomando') || (eliteTypeChangeCost(member.level).oro ?? 0) > s.resources.oro} onClick={() => dispatch({ type: 'changeEliteType', id: member.id, newType: t })} className="rounded-lg px-2 py-1 text-[11px] font-bold enabled:hover:brightness-125 disabled:opacity-35" style={{ background: `${TYPE_META[t].color}22`, color: TYPE_META[t].color, border: `1px solid ${TYPE_META[t].color}55` }}>
                    {TYPE_META[t].icon} {TYPE_META[t].label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {champOpen && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar cfg={s.player.avatar} size={80} square rounded={18} ring="#fbbf24" className="shrink-0" />
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-amber-300">{s.champion.title}</div>
                <h2 className="font-display text-xl font-extrabold text-white">{s.player.name}</h2>
                <div className="mt-1"><LevelChip level={eliteLevelFor(s, s.champion.level)} /></div>
              </div>
            </div>
            <div className="text-sm text-slate-300">Poder <b className="text-amber-300">{elitePower(eliteLevelFor(s, s.champion.level))}</b> <span className="text-xs text-slate-500">· nivel {s.champion.level}/{eliteMaxLevel('champion')}</span></div>
            <TeamRow team={s.champion.team} prefix="champ" />
            <ActionButton label={`Subir a nivel ${s.champion.level + 1}`} cost={eliteUpgradeCost(s.champion.level)} resources={s.resources} maxed={s.champion.level >= eliteMaxLevel('champion')} lock={lockText(s, 'altomando')} variant="gold" onClick={() => dispatch({ type: 'upgradeElite', id: 'champion' })} />
            <p className="text-xs text-slate-500">El aspecto de tu Campeón se cambia desde la tarjeta con tu nombre, en el menú.</p>
          </div>
        )}
      </Drawer>
    </section>
  );
}
