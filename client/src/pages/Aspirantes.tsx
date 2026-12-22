import { BattleReportView } from '../components/BattleReportView';
import { AspirantUpgrade } from '../components/AspirantUpgrade';
import { ChallengerCard } from '../components/ChallengerCard';
import { SectionTitle } from '../components/ui';
import { formatDuration } from '../domain/formulas';
import { useGame } from '../store/GameProvider';

export function Aspirantes() {
  const { state: s } = useGame();
  const waiting = s.challengers.length < s.aspirantSlots && s.nextArrival > 0;
  return (
    <div>
      <SectionTitle
        icon="⚔️"
        title="Aspirantes"
        subtitle="Quién intenta superar tu Liga, por dónde va, su equipo y los Kurimons que ha conseguido. Si te superan, cuanto más tarden más oro y gemas recibes. Si se rinden, recibes oro, y una gema cada 4 rendiciones."
      />
      <AspirantUpgrade />
      {waiting && <p className="mb-3 text-sm text-slate-400">Próximo aspirante en <b className="text-amber-300">{formatDuration(s.nextArrival)}</b>.</p>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {s.challengers.map((c) => <ChallengerCard key={c.id} c={c} s={s} />)}
      </div>
      {s.challengers.length === 0 && <p className="text-sm text-slate-500">No hay aspirantes ahora mismo: aprovecha para preparar la Liga.</p>}

      <section className="mt-6">
        <h2 className="mb-2 font-display text-xl font-extrabold text-white">🥊 Últimos combates</h2>
        <div className="space-y-2">
          {s.battles.slice(0, 8).map((b) => <BattleReportView key={b.id} r={b} />)}
          {s.battles.length === 0 && <p className="text-sm text-slate-500">Todavía no ha habido ningún combate.</p>}
        </div>
      </section>
    </div>
  );
}
