import { Growth } from './Growth';
import type { Dispatch } from 'react';
import { CreatureArt } from './art';
import { StatGrid, StatusPill } from './creature';
import { CostLabel, LevelChip, LockNote, ProgressBar, RarityBadge, TypeBadges } from './ui';
import { CREATURE_TYPES, MAX_MOVES, TYPE_META, gymKey } from '../domain/constants';
import { creaturePower, creatureXpToNext, isUnlocked, learnMoveCost, lockText, specialtyBonus } from '../domain/formulas';
import { ratioVs, typesOf } from '../domain/typechart';
import type { Creature, GameAction, GameState, Leader } from '../domain/types';

/** Ficha de una criatura: datos, estadísticas y editor de ataques. Las acciones van como children. */
export function CreatureDetailBody({ c, s, dispatch, children }: { c: Creature; s: GameState; dispatch: Dispatch<GameAction>; children?: React.ReactNode }) {
  const color = TYPE_META[c.type].color;
  const gymId = s.leaders.find((l) => l.id === c.leaderId)?.gymId;
  // En un gimnasio hay que abrir "Cambiar habilidades"; fuera de ellos, solo cuesta oro.
  const movesKey = c.status === 'assigned' && gymId ? gymKey(gymId, 'ataques') : null;
  const canMoves = !movesKey || isUnlocked(s, movesKey);
  return (
    <div className="space-y-4">
      <div className="text-center">
        <CreatureArt id={c.id} type={c.type} name={c.name} size={160} className="anim-float mx-auto" />
        <h2 className="font-display text-2xl font-extrabold text-white">{c.name}</h2>
        <div className="mt-1 flex items-center justify-center gap-2">
          <TypeBadges type={c.type} type2={c.type2} />
          <RarityBadge rarity={c.rarity} />
          <LevelChip level={c.level} color={color} />
        </div>
        <div className="mt-2"><StatusPill c={c} s={s} /></div>
      </div>
      <ProgressBar value={c.xp} max={creatureXpToNext(c.level)} color={color} label={<><span>Experiencia</span><span>{c.xp}/{creatureXpToNext(c.level)}</span></>} />
      <Growth c={c} />
      <StatGrid c={c} s={s} dispatch={dispatch} />

      <div className="card space-y-2 p-3">
        <div className="font-display text-sm font-extrabold text-white">⚔️ Ataques ({c.moves.length}/{MAX_MOVES})</div>
        <div className="flex flex-wrap gap-1.5">
          {c.moves.map((m, i) => (
            <span key={m} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold" style={{ background: `${TYPE_META[m].color}22`, color: TYPE_META[m].color, border: `1px solid ${TYPE_META[m].color}55` }}>
              {TYPE_META[m].icon} {TYPE_META[m].label}{i === 0 && <span className="text-[10px] opacity-60"> · innato</span>}
              {i > 0 && canMoves && <button title="Olvidar" onClick={() => dispatch({ type: 'forgetMove', creatureId: c.id, moveType: m })} className="ml-1 opacity-70 hover:opacity-100">✕</button>}
            </span>
          ))}
        </div>
        {!canMoves ? (
          <LockNote text={`Cambiar habilidades: ${lockText(s, movesKey!)} en su gimnasio`} />
        ) : c.moves.length < MAX_MOVES ? (
          <>
            <div className="text-[11px] text-slate-400">Enseñar un ataque de otro tipo · <CostLabel cost={learnMoveCost(c)} resources={s.resources} /></div>
            <div className="flex flex-wrap gap-1">
              {CREATURE_TYPES.filter((t) => !c.moves.includes(t)).map((t) => (
                <button key={t} title={TYPE_META[t].label} disabled={(learnMoveCost(c).oro ?? 0) > s.resources.oro} onClick={() => dispatch({ type: 'learnMove', creatureId: c.id, moveType: t })} className="rounded-md bg-white/5 px-1.5 py-1 text-xs hover:bg-white/15 disabled:opacity-40">
                  {TYPE_META[t].icon}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="text-[11px] text-slate-500">Para aprender otro ataque, olvida uno primero (✕).</div>
        )}
      </div>
      {children}
    </div>
  );
}

/** Lista de criaturas libres para elegir, ordenadas por lo bien que encajan contra los aspirantes actuales. */
export function CreaturePicker({ s, leader, onPick, disabled = false }: { s: GameState; leader?: Leader; onPick: (c: Creature) => void; disabled?: boolean }) {
  const specialty = leader?.specialty;
  const bonus = leader ? Math.round(specialtyBonus(leader) * 100) : 0;
  const available = s.creatures.filter((c) => c.status === 'available');
  const rows = available
    .map((c) => {
      const defs = [{ types: typesOf(c), moves: [...new Set([...c.moves, ...typesOf(c)])] }];
      const vals = s.challengers.flatMap((ch) => ch.team.map((m) => ratioVs(typesOf(m), defs)));
      return { c, adv: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 1 };
    })
    .sort((a, b) => b.adv - a.adv);
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-400">Ordenadas por ventaja de tipos contra los aspirantes actuales (verde = les va bien).{specialty && ` Las de tipo ${TYPE_META[specialty].label} dan +${bonus}% con este líder.`}</p>
      {rows.map(({ c, adv }) => (
        <button key={c.id} disabled={disabled} onClick={() => onPick(c)} className="card card-hover flex w-full items-center gap-3 p-2 text-left disabled:opacity-50" style={{ ['--accent' as string]: TYPE_META[c.type].color }}>
          <CreatureArt id={c.id} type={c.type} name={c.name} size={48} />
          <div className="flex-1">
            <div className="font-bold text-white">{c.name}</div>
            <div className="text-xs text-slate-400">Nv. {c.level} · Poder {creaturePower(c)} · {c.moves.map((m) => TYPE_META[m].icon).join(' ')}</div>
          </div>
          <TypeBadges type={c.type} type2={c.type2} />
          {specialty && typesOf(c).includes(specialty) && <b className="text-[10px] text-emerald-400">+{bonus}%</b>}
          <b className="w-12 text-right text-sm" style={{ color: adv > 1.15 ? '#4ade80' : adv < 0.9 ? '#f87171' : '#cbd5e1' }}>x{adv.toFixed(1)}</b>
        </button>
      ))}
      {rows.length === 0 && <p className="text-sm text-slate-500">No quedan Kurimons libres. Retira alguno de otro equipo o del mapa.</p>}
    </div>
  );
}
