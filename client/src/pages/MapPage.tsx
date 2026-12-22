import { Explore } from '../components/Explore';
import { useRef, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { ChallengerCard } from '../components/ChallengerCard';
import { challengerAvatar, challengerColor } from '../components/challengerLook';
import { BattleReportView } from '../components/BattleReportView';
import { CreatureDetailBody, CreaturePicker } from '../components/CreatureDetail';
import { WorldMap } from '../components/WorldMap';
import { Drawer, LockNote, SectionTitle } from '../components/ui';
import { UnlockCard } from '../components/UnlockCard';
import { GLOBAL_PERKS, STAGE_NAMES, TYPE_META } from '../domain/constants';
import { guardPower, isUnlocked, lockText } from '../domain/formulas';
import { useGame } from '../store/GameProvider';
import type { Go } from '../store/useRoute';

export function MapPage({ go, param }: { go: Go; param: string | null }) {
  const { state: s } = useGame();
  const zones = param !== null;
  const tab = (on: boolean) => `flex-1 rounded-full px-3 py-2 text-sm font-bold ${on ? 'bg-violet-500 text-white' : 'bg-white/5 text-slate-400'}`;
  return (
    <div>
      <div className="mb-4 flex gap-2">
        <button className={tab(!zones)} onClick={() => go('mapa')}>🏟️ La Liga</button>
        <button className={tab(zones)} onClick={() => go('mapa', 'zonas')}>🧭 Explorar {s.encounter ? '❗' : ''}</button>
      </div>
      {zones ? <Explore zoneId={param === 'zonas' ? null : param} /> : <LeagueMap go={go} />}
    </div>
  );
}

function LeagueMap({ go }: { go: Go }) {
  const { state: s, dispatch } = useGame();
  const [seg, setSeg] = useState<number | null>(null);
  const [swapping, setSwapping] = useState(false);
  const guardOf = (k: number) => s.creatures.find((c) => c.status === 'guarding' && c.guardSegment === k);
  const guard = seg ? guardOf(seg) : undefined;
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const open = s.challengers.find((c) => c.id === detail);
  /** Marca al aspirante y mueve la pantalla y el mapa hasta donde está. */
  const locate = (id: string) => {
    setSelected(id);
    mapRef.current?.querySelector(`[data-challenger="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  };
  const nChallengers = (k: number) => s.challengers.filter((c) => c.stage === k).length;

  return (
    <div>
      <SectionTitle
        icon="🗺️"
        title="Mapa de la Liga"
        subtitle="Entre un gimnasio y el siguiente hay un mini combate contra un guardián. Mira por dónde va cada aspirante y, cuando puedas, cambia a los guardianes, sus ataques y su entrenamiento, igual que en los gimnasios."
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {s.challengers.map((c) => (
          <button
            key={c.id}
            onClick={() => locate(c.id)}
            className={`inline-flex items-center gap-2 rounded-full bg-white/5 py-1 pl-1 pr-3 text-left text-xs text-slate-300 hover:bg-white/10 ${selected === c.id ? 'ring-2 ring-amber-300' : ''}`}
          >
            <span className="overflow-hidden rounded-full border-2" style={{ borderColor: challengerColor(c) }}>
              <Avatar cfg={challengerAvatar(c)} size={30} square className="block" />
            </span>
            <span><b className="block text-white">{c.name}</b>📍 {STAGE_NAMES[Math.min(c.stage, 12)]}</span>
          </button>
        ))}
        {s.challengers.length === 0 && <span className="text-xs text-slate-500">Ahora no hay aspirantes en el mapa.</span>}
      </div>
      <div ref={mapRef} className="card overflow-hidden p-2">
        <WorldMap s={s} onStage={(stage) => go('gimnasios', stage < 8 ? s.gyms[stage].id : undefined)} onSegment={setSeg} selected={selected} onChallenger={(id) => { setSelected(id); setDetail(id); }} />
      </div>
      <div className="mt-3 max-w-xs"><UnlockCard unlockKey="camino" {...GLOBAL_PERKS.camino} hint="Poner y cambiar los Kurimons de los mini combates" /></div>

      <p className="mt-3 text-xs text-slate-500">Pulsa la ficha de un aspirante para localizarlo y su muñequito para ver su equipo. Pulsa un pueblo para entrar en su gimnasio. Los círculos con un Kurimon en mitad del camino son los mini combates. Entre el pueblo 7 y el 8 se cruza el río en barco. Un aspirante se detiene a estudiar al guardián y puede cambiar de equipo si sus tipos no encajan.</p>

      <section className="mt-6">
        <h2 className="mb-1 font-display text-xl font-extrabold text-white">🥊 Últimos combates</h2>
        <p className="mb-3 text-sm text-slate-400">Los combates son automáticos: los Kurimons salen de uno en uno, los dos atacan a la vez y sigue en pie el que sobreviva. Pulsa “Ver combate” para verlo.</p>
        <div className="space-y-2">
          {s.battles.slice(0, 6).map((b) => <BattleReportView key={b.id} r={b} />)}
          {s.battles.length === 0 && <p className="text-sm text-slate-500">Todavía no ha habido ningún combate.</p>}
        </div>
      </section>

      <Drawer open={!!open} onClose={() => setDetail(null)} accent={open ? challengerColor(open) : undefined}>
        {open && <ChallengerCard c={open} s={s} />}
      </Drawer>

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
                {isUnlocked(s, 'camino') ? (
                  <>
                    <button className="btn w-full" onClick={() => setSwapping(true)}>🔁 Cambiar por otro Kurimon</button>
                    <button className="btn btn-ghost w-full" onClick={() => dispatch({ type: 'removeGuard', creatureId: guard.id })}>↩ Retirar del camino</button>
                  </>
                ) : (
                  <LockNote text={lockText(s, 'camino') ?? ''} />
                )}
              </CreatureDetailBody>
            ) : !isUnlocked(s, 'camino') ? (
              <LockNote text={lockText(s, 'camino') ?? ''} />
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
