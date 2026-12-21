import { useState } from 'react';
import { BattleReportView } from '../components/BattleReportView';
import { ChallengerCard } from '../components/ChallengerCard';
import { CreatureDetailBody, CreaturePicker } from '../components/CreatureDetail';
import { Drawer, LockNote, SectionTitle } from '../components/ui';
import { STAGE_NAMES, TYPE_META } from '../domain/constants';
import { maxActiveChallengers } from '../domain/constants';
import { formatDuration, guardPower, isUnlocked, lockText } from '../domain/formulas';
import { useGame } from '../store/GameProvider';
import type { Go } from '../store/useRoute';

/** Posición de cada etapa en el mapa (0-7 gimnasios, 8-11 Alto Mando, 12 Campeón). */
const NODES: [number, number][] = [
  [50, 395], [130, 345], [215, 395], [305, 345], [395, 395], [485, 335], [575, 285], [430, 125],
  [350, 100], [300, 114], [248, 106], [190, 100], [100, 92],
];
const LABELS = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'AM1', 'AM2', 'AM3', 'AM4', '👑'];
const DOT_COLORS = ['#E24B4A', '#378ADD', '#BA7517', '#7F77DD', '#D4537E'];

const mid = (k: number): [number, number] => [(NODES[k - 1][0] + NODES[k][0]) / 2, (NODES[k - 1][1] + NODES[k][1]) / 2];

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
        <svg viewBox="0 0 680 440" className="w-full" role="img" aria-label="Mapa de la Liga">
          <rect width="680" height="440" rx="12" fill="#d9ead3" />
          <rect x="0" y="230" width="270" height="210" fill="#b6d7a8" />
          <rect x="270" y="230" width="200" height="210" fill="#fff2b3" />
          <rect x="470" y="190" width="210" height="250" fill="#d5cdc3" />
          <polygon points="470,440 520,300 560,350 600,250 640,330 680,290 680,440" fill="#b9ada0" />
          <rect x="230" y="0" width="330" height="215" fill="#a9d1f0" />
          <rect x="0" y="0" width="230" height="230" fill="#e4dcc8" />
          <ellipse cx="385" cy="115" rx="105" ry="58" fill="#cfe3a6" />
          <rect x="215" y="98" width="75" height="22" fill="#c9b78b" />
          <rect x="560" y="0" width="120" height="190" fill="#eef3f8" />
          {[['Llanura y bosque', 70, 434, '#27500A'], ['Zona eléctrica', 285, 424, '#633806'], ['Montaña', 565, 424, '#3d3a36'], ['Mar', 420, 36, '#0C447C'], ['Meseta de la Liga', 20, 28, '#444'], ['Cumbre nevada', 575, 28, '#444']].map(([t, x, y, c]) => (
            <text key={t as string} x={x as number} y={y as number} fontSize="12" fill={c as string}>{t}</text>
          ))}
          <polyline points={NODES.map((n) => n.join(',')).join(' ')} fill="none" stroke="#5E5E5E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 8" />
          <line x1={NODES[6][0]} y1={NODES[6][1]} x2={NODES[7][0]} y2={NODES[7][1]} stroke="#185FA5" strokeWidth="3" strokeDasharray="8 6" />

          {NODES.map((n, i) => (
            <g key={i} className="cursor-pointer" onClick={() => go('gimnasios', i < 8 ? s.gyms[i].id : undefined)}>
              <title>{i < 8 ? `Entrar en ${s.gyms[i].name}` : 'Ver el Alto Mando y el Campeón en Gimnasios'}</title>
              <circle cx={n[0]} cy={n[1]} r={i >= 8 ? 8 : 10} fill={i === 12 ? '#fbbf24' : i >= 8 ? '#a78bfa' : TYPE_META[s.gyms[i].type].color} stroke="#333" strokeWidth="2" />
              <text x={n[0]} y={n[1] + (i >= 7 && i <= 11 ? -15 : i === 12 ? -15 : 25)} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#222">{LABELS[i]}</text>
            </g>
          ))}

          {Array.from({ length: 12 }, (_, i) => i + 1).map((k) => {
            const [x, y] = mid(k);
            const g = guardOf(k);
            return (
              <g key={k} className="cursor-pointer" onClick={() => setSeg(k)}>
                <circle cx={x} cy={y} r={12} fill={g ? TYPE_META[g.type].color : '#fff'} fillOpacity={g ? 1 : 0.85} stroke={g ? '#222' : '#888'} strokeWidth="1.5" strokeDasharray={g ? '0' : '3 3'} />
                <text x={x} y={y + 4} textAnchor="middle" fontSize={g ? 12 : 13} fill="#444">{g ? TYPE_META[g.type].icon : '+'}</text>
              </g>
            );
          })}

          {s.challengers.map((c, i) => {
            const k = Math.min(c.stage, 12);
            const crossing = c.status === 'cruzando' && k >= 1;
            const [bx, by] = crossing ? mid(k) : NODES[k];
            const x = bx + (i - 2) * 7;
            const y = by - 18 - (crossing ? 4 : 0);
            return (
              <g key={c.id}>
                <title>{`${c.name} — ${STAGE_NAMES[k]} (${c.status})`}</title>
                <circle cx={x} cy={y} r={7} fill={DOT_COLORS[i % 5]} stroke="#fff" strokeWidth="2" className={c.status === 'adaptando' ? 'anim-pulse' : ''} style={{ transition: 'cx .8s, cy .8s' }} />
                <text x={x} y={y + 3.5} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fff">{c.name[0]}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="mt-3 text-xs text-slate-500">Pulsa un gimnasio para entrar en él (el Alto Mando te lleva a la sección de Gimnasios). Cada círculo del camino es un mini combate; los vacíos (“+”) son tramos sin guardián. El barco cruza el mar entre el Gimnasio 7 y el 8. Un aspirante se detiene a estudiar al guardián y puede cambiar de equipo si sus tipos no encajan.</p>

      <section className="mt-6">
        <h2 className="mb-1 font-display text-xl font-extrabold text-white">⚔️ Aspirantes en tu Liga</h2>
        <p className="mb-3 text-sm text-slate-400">
          Cada color del mapa es uno de ellos. Si te superan, recibes gemas; si se rinden, también unas pocas.
          {s.challengers.length < maxActiveChallengers(s.totals.leagueBreaches) && s.nextArrival > 0 && <> Próximo aspirante en <b className="text-amber-300">{formatDuration(s.nextArrival)}</b>.</>}
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          {s.challengers.map((c) => <ChallengerCard key={c.id} c={c} s={s} />)}
        </div>
        {s.challengers.length === 0 && <p className="text-sm text-slate-500">No hay aspirantes ahora mismo: aprovecha para preparar la Liga.</p>}
      </section>

      <section className="mt-6">
        <h2 className="mb-1 font-display text-xl font-extrabold text-white">🥊 Últimos combates</h2>
        <p className="mb-3 text-sm text-slate-400">Los combates son automáticos y por turnos: cada bicho se enfrenta de uno en uno, con sus ataques, su tipo y su nivel. Pulsa uno para ver qué pasó.</p>
        <div className="space-y-2">
          {s.battles.slice(0, 6).map((b, i) => <BattleReportView key={b.id} r={b} open={i === 0} />)}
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
                    <button className="btn w-full" onClick={() => setSwapping(true)}>🔁 Cambiar por otra criatura</button>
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
