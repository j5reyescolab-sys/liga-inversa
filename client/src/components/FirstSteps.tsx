import { useGame } from '../store/GameProvider';
import type { Go } from '../store/useRoute';

/** Guía del principio: capturar, mejorar, adaptar y defender. Desaparece al completarla. */
export function FirstSteps({ go }: { go: Go }) {
  const { state: s } = useGame();
  const mine = s.creatures.filter((c) => c.id.startsWith('cr-b'));
  const steps: { done: boolean; title: string; hint: string; to: () => void }[] = [
    { done: mine.length > 0, title: 'Captura tu primer Kurimon', hint: 'Explorar la Pradera Brisa es gratis.', to: () => go('mapa', 'pradera') },
    { done: s.creatures.some((c) => c.level > 5 && c.id.startsWith('cr-b')), title: 'Súbele de nivel', hint: 'En su ficha, apartado "Crecer". A nivel 12 muchos evolucionan.', to: () => go('kuridex', 'mios') },
    { done: mine.some((c) => Object.keys(c.training ?? {}).length > 0 || c.moves.length > 1), title: 'Adáptalo a lo que necesites', hint: 'Entrena una estadística o enséñale un ataque de otro tipo.', to: () => go('kuridex', 'mios') },
    { done: mine.some((c) => c.status === 'assigned'), title: 'Ponlo a defender el Gimnasio 1', hint: 'Entra en el gimnasio y añádelo o cámbialo por otro.', to: () => go('gimnasios', 'gym-1') },
    { done: s.gyms[0].fortification > 0, title: 'Fortifica el Gimnasio 1', hint: 'Súbelo dos niveles y añade un combate antes del líder.', to: () => go('gimnasios', 'gym-1') },
  ];
  const next = steps.findIndex((x) => !x.done);
  if (next < 0) return null;
  return (
    <section className="card p-4" style={{ border: '1px solid rgba(251,191,36,.45)' }}>
      <h2 className="font-display text-lg font-extrabold text-white">🧭 Primeros pasos · {steps.filter((x) => x.done).length}/{steps.length}</h2>
      <ol className="mt-2 space-y-1.5">
        {steps.map((x, i) => (
          <li key={x.title} className={`flex items-center gap-3 rounded-lg p-2 ${i === next ? 'bg-amber-300/10' : 'bg-black/20'}`}>
            <span className="text-lg">{x.done ? '✅' : i === next ? '👉' : '⚪'}</span>
            <div className="min-w-0 flex-1">
              <div className={`text-sm font-bold ${x.done ? 'text-slate-500 line-through' : 'text-white'}`}>{x.title}</div>
              {i === next && <div className="text-xs text-slate-400">{x.hint}</div>}
            </div>
            {i === next && <button className="btn btn-gold !py-1.5 text-xs" onClick={x.to}>Ir</button>}
          </li>
        ))}
      </ol>
    </section>
  );
}
