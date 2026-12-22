import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CreatureArt } from './art';
import { ATTACK_FX, AttackFx, attackName } from './AttackFx';
import type { CreatureType } from '../domain/types';
import { TYPE_META } from '../domain/constants';
import type { BattleReport, Hit, TeamLine } from '../domain/battle';

const WatchContext = createContext<(r: BattleReport) => void>(() => {});

/** Abre el visor de un combate desde cualquier pantalla. */
export const useWatchBattle = () => useContext(WatchContext);

export function BattleViewerProvider({ children }: { children: ReactNode }) {
  // Se guarda el informe entero: sigue viéndose aunque el aspirante ya se haya ido.
  const [report, setReport] = useState<BattleReport | null>(null);
  return (
    <WatchContext.Provider value={setReport}>
      {children}
      {report && createPortal(<Arena key={report.id} r={report} onClose={() => setReport(null)} />, document.body)}
    </WatchContext.Provider>
  );
}

const effText = (h: Hit) => (h.dodged ? '¡Esquivado!' : h.eff === 0 ? 'No le afecta' : h.eff >= 2 ? '¡Súper eficaz!' : h.eff < 1 ? 'Poco eficaz' : '');

function TeamDots({ team, hp, active }: { team: TeamLine[]; hp: number[]; active: number }) {
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {team.map((m, i) => (
        <div key={i} title={m.name} className={`rounded-lg p-0.5 ${i === active ? 'ring-2 ring-amber-300' : ''}`} style={{ opacity: hp[i] <= 0 ? 0.25 : 1, filter: hp[i] <= 0 ? 'grayscale(1)' : undefined }}>
          <CreatureArt id={`dot-${m.name}-${i}`} type={m.type} name={m.name} size={30} />
        </div>
      ))}
    </div>
  );
}

function Corner({ m, hp, taken, step, side }: { m: TeamLine; hp: number; taken: Hit | null; step: number; side: 'left' | 'right' }) {
  const color = hp > 50 ? '#4ade80' : hp > 20 ? '#fbbf24' : '#f87171';
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
      <div className="w-full max-w-[220px]">
        <div className="flex items-baseline justify-between text-sm">
          <b className="truncate text-white">{m.name}</b>
          <span className="text-[11px] text-slate-400">Nv. {m.level}</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-black/50">
          <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${hp}%`, background: color, transitionDelay: 'calc(.65s * var(--f))' }} />
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500">{[m.type, m.type2].filter(Boolean).map((t) => `${TYPE_META[t!].icon} ${TYPE_META[t!].label}`).join(' · ')}</div>
      </div>
      <div className="relative">
        {/* La clave cambia en cada choque para repetir la embestida. */}
        <div key={step} className={step >= 0 ? (side === 'left' ? 'anim-lunge-right' : 'anim-lunge-left') : ''}>
          <div className={hp <= 0 ? 'anim-faint' : ''} style={side === 'right' ? { transform: 'scaleX(-1)' } : undefined}>
            <CreatureArt id={`arena-${m.name}`} type={m.type} name={m.name} size={150} bare />
          </div>
        </div>
        {taken && (
          <div key={`d${step}`} className="anim-damage pointer-events-none absolute inset-x-0 top-1 z-10 text-center">
            {taken.dmg > 0 && <div className="text-3xl font-black text-red-500 [text-shadow:0_2px_0_#000]">−{taken.dmg}</div>}
            {effText(taken) && <div className="mx-auto w-fit whitespace-nowrap rounded-full bg-black/80 px-2 text-[11px] font-bold text-amber-200">{effText(taken)}</div>}
          </div>
        )}
      </div>
      <div className="h-5 text-xs text-slate-400">{hp <= 0 ? <b className="text-red-300">¡Fuera de combate!</b> : ''}</div>
    </div>
  );
}

/** Tipos que se ven en el ataque: el del golpe y, si el Kurimon tiene dos tipos, también el otro. */
const attackTypes = (m: TeamLine, h: Hit): CreatureType[] => {
  const other = [m.type, m.type2].find((t) => t && t !== h.move);
  return m.type2 && other ? [h.move, other] : [h.move];
};

function Arena({ r, onClose }: { r: BattleReport; onClose: () => void }) {
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const last = r.log.length - 1;
  const done = step >= last;

  useEffect(() => {
    if (!playing || done) return;
    const id = setTimeout(() => setStep((x) => x + 1), (step < 0 ? 600 : 1600) / speed);
    return () => clearTimeout(id);
  }, [playing, done, step, speed]);

  // Vida de cada Kurimon tal y como está en este momento del combate.
  const aHp = r.asp.map(() => 100);
  const lHp = r.lg.map(() => 100);
  for (let i = 0; i <= step; i++) {
    aHp[r.log[i].a] = r.log[i].aHp;
    lHp[r.log[i].l] = r.log[i].lHp;
  }
  const round = step >= 0 ? r.log[step] : null;
  const a = round?.a ?? r.log[0]?.a ?? 0;
  const l = round?.l ?? r.log[0]?.l ?? 0;
  const aspWon = r.winner === 'asp';
  const btn = 'btn btn-ghost !px-3 !py-1.5 text-xs';

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm" onClick={onClose}>
      <div className="card anim-fade max-h-full w-full max-w-2xl space-y-3 overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-display text-lg font-extrabold text-white">{r.place}</div>
            <div className="text-xs text-slate-400">Choque {Math.max(0, step + 1)} de {r.log.length}</div>
          </div>
          <button className={btn} onClick={onClose}>✕ Cerrar</button>
        </div>

        <div className="flex justify-between gap-2 text-xs font-bold">
          <span className="text-orange-300">⚔️ {r.challenger}</span>
          <span className="text-sky-300">🛡️ Tu Liga</span>
        </div>

        {r.asp[a] && r.lg[l] && (
          <div
            className="relative overflow-hidden rounded-2xl p-3"
            style={{
              ['--f' as string]: 1 / speed,
              background: `radial-gradient(ellipse 60% 70% at 12% 75%, ${TYPE_META[r.asp[a].type].color}55, transparent 70%), radial-gradient(ellipse 60% 70% at 88% 75%, ${TYPE_META[r.lg[l].type].color}55, transparent 70%), linear-gradient(180deg, #0e1030 0%, #23215a 60%, #1c3a3a 100%)`,
            }}
          >
            {/* Suelo de la arena */}
            <div className="absolute bottom-6 left-[6%] h-10 w-[38%] rounded-[50%] blur-[1px]" style={{ background: `${TYPE_META[r.asp[a].type].color}55` }} />
            <div className="absolute bottom-6 right-[6%] h-10 w-[38%] rounded-[50%] blur-[1px]" style={{ background: `${TYPE_META[r.lg[l].type].color}55` }} />
            <div className="relative flex items-start justify-between gap-3">
              <Corner m={r.asp[a]} hp={aHp[a]} taken={round?.lHit ?? null} step={step} side="left" />
              <Corner m={r.lg[l]} hp={lHp[l]} taken={round?.aHit ?? null} step={step} side="right" />
            </div>
            {round && (
              <div key={`fx${step}`}>
                <AttackFx types={attackTypes(r.asp[a], round.aHit)} from="left" dodged={round.aHit.dodged} />
                <AttackFx types={attackTypes(r.lg[l], round.lHit)} from="right" dodged={round.lHit.dodged} />
              </div>
            )}
          </div>
        )}
        {round && r.asp[a] && r.lg[l] && (
          <div className="grid grid-cols-2 gap-3 text-center text-xs font-extrabold">
            <span style={{ color: ATTACK_FX[round.aHit.move].color }}>¡{attackName(attackTypes(r.asp[a], round.aHit))}!</span>
            <span style={{ color: ATTACK_FX[round.lHit.move].color }}>¡{attackName(attackTypes(r.lg[l], round.lHit))}!</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <TeamDots team={r.asp} hp={aHp} active={a} />
          <TeamDots team={r.lg} hp={lHp} active={l} />
        </div>

        {done && (
          <div className={`anim-fade rounded-xl p-3 text-center font-display text-lg font-extrabold ${aspWon ? 'bg-red-500/15 text-red-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
            {aspWon ? `Gana ${r.challenger}` : '¡Tu Liga resiste!'}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button className={btn} onClick={() => { setStep(-1); setPlaying(true); }}>⏮ Repetir</button>
          <button className={btn} disabled={done} onClick={() => setPlaying((p) => !p)}>{playing && !done ? '⏸ Pausa' : '▶ Seguir'}</button>
          <button className={btn} disabled={done} onClick={() => setStep(last)}>⏭ Final</button>
          {[1, 2, 4].map((v) => (
            <button key={v} onClick={() => setSpeed(v)} className={`rounded-lg px-2.5 py-1 text-xs font-bold ${speed === v ? 'bg-violet-500 text-white' : 'bg-white/5 text-slate-400'}`}>x{v}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
