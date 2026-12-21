import { useState } from 'react';
import { BattleReportView } from '../components/BattleReportView';
import { CreatureDetailBody, CreaturePicker } from '../components/CreatureDetail';
import { CHALLENGER_COLORS, WorldMap } from '../components/WorldMap';
import { Drawer, LockNote, SectionTitle } from '../components/ui';
import { STAGE_NAMES, TYPE_META } from '../domain/constants';
import { guardPower, isUnlocked, lockText } from '../domain/formulas';
import { useGame } from '../store/GameProvider';
import type { Go } from '../store/useRoute';

export function MapPage({ go }: { go: Go }) {
  const { state: s, dispatch } = useGame();
  const [seg, setSeg] = useState<number | null>(null);
  const [swapping, setSwapping] = useState(false);
  const guardOf = (k: number) => s.creatures.find((c) => c.status === 'guarding' && c.guardSegment === k);
  const guard = seg ? guardOf(seg) : undefined;
  const nChallengers = (k: number) => s.challengers.filter((c) => c.stage === k).length;

  return (
    <div>
      <SectionTitle
        icon="🗺️"
        title="Mapa de la Liga"
        subtitle="Entre un gimnasio y el siguiente hay un mini combate contra un guardián. Mira por dónde va cada aspirante y, cuando puedas, cambia a los guardianes, sus ataques y su entrenamiento, igual que en los gimnasios."
      />
      <div className="card overflow-hidden p-2">
        <WorldMap s={s} onStage={(stage) => go('gimnasios', stage < 8 ? s.gyms[stage].id : undefined)} onSegment={setSeg} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {s.challengers.map((c, i) => (
          <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-slate-300">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: CHALLENGER_COLORS[i % 5] }} />
            {c.name} · {STAGE_NAMES[Math.min(c.stage, 12)]}
          </span>
        ))}
      </div>

      <p className="mt-3 text-xs text-slate-500">Pulsa un pueblo para entrar en su gimnasio. Los círculos con un Kurimon en mitad del camino son los mini combates. Entre el pueblo 7 y el 8 se cruza el río en barco. Un aspirante se detiene a estudiar al guardián y puede cambiar de equipo si sus tipos no encajan.</p>

      <section className="mt-6">
        <h2 className="mb-1 font-display text-xl font-extrabold text-white">🥊 Últimos combates</h2>
        <p className="mb-3 text-sm text-slate-400">Los combates son automáticos: los Kurimons salen de uno en uno, los dos atacan a la vez y sigue en pie el que sobreviva. Pulsa “Ver combate” para verlo.</p>
        <div className="space-y-2">
          {s.battles.slice(0, 6).map((b) => <BattleReportView key={b.id} r={b} />)}
          {s.battles.length === 0 && <p className="text-sm text-slate-500">Todavía no ha habido ningún combate.</p>}
        </div>
      </section>

      <Drawer open={seg !== null} onClose={() => setSeg(null)} accent={guard ? TYPE_META[guard.type].color : undefined}>
        {seg !== null && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-violet-300">Tramo {seg}{seg === 7 ? ' · barco' : ''}</div>
              <h2 className="font-display text-xl font-extrabold text-white">Camino a {STAGE_NAMES[seg]}</h2>
              <p className="text-xs text-slate-400">Aspirantes esperando en esta etapa: {nChallengers(seg)}</p>
            </div>
            {guard ? (
              <CreatureDetailBody c={guard} s={s} dispatch={dispatch}>
                <div className="rounded-lg bg-black/25 p-2 text-center text-xs text-slate-400">Mini combate · poder de guardián <b className="text-amber-300">{guardPower(guard)}</b></div>
                {isUnlocked(s, 'guardians') ? (
                  <>
                    <button className="btn w-full" onClick={() => setSwapping(true)}>🔁 Cambiar por otro Kurimon</button>
                    <button className="btn btn-ghost w-full" onClick={() => dispatch({ type: 'removeGuard', creatureId: guard.id })}>↩ Retirar del camino</button>
                  </>
                ) : (
                  <LockNote text={lockText(s, 'guardians') ?? ''} />
                )}
              </CreatureDetailBody>
            ) : !isUnlocked(s, 'guardians') ? (
              <LockNote text={lockText(s, 'guardians') ?? ''} />
            ) : (
              <CreaturePicker s={s} onPick={(c) => dispatch({ type: 'placeGuard', creatureId: c.id, segment: seg })} />
            )}
          </div>
        )}
      </Drawer>

      <Drawer open={swapping && !!guard} onClose={() => setSwapping(false)} accent="#7c5cff">
        {guard && (
          <div>
            <h2 className="font-display text-xl font-extrabold text-white">Elegir el relevo</h2>
            <p className="mb-3 text-sm text-slate-400">Sustituye a {guard.name} en el mini combate del tramo {seg}.</p>
            <CreaturePicker s={s} onPick={(c) => { dispatch({ type: 'swapGuard', outId: guard.id, inId: c.id }); setSwapping(false); }} />
          </div>
        )}
      </Drawer>
    </div>
  );
}
