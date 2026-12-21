import { STAGE_COUNT, STAGE_NAMES } from '../domain/constants';
import type { Challenger } from '../domain/types';

/** Pista de 13 etapas: 8 gimnasios, 4 Alto Mando, Campeón. */
export function ChallengerTrack({ ch }: { ch: Challenger }) {
  return (
    <div>
      <div className="flex items-center gap-[3px]">
        {Array.from({ length: STAGE_COUNT }, (_, i) => {
          const done = i < ch.stage;
          const current = i === ch.stage;
          const kind = i < 8 ? '#7c5cff' : i < 12 ? '#f0abfc' : '#fbbf24';
          return (
            <div
              key={i}
              title={STAGE_NAMES[i]}
              className={`h-3 flex-1 rounded-sm transition-all duration-500 ${current ? 'anim-pulse' : ''}`}
              style={{
                background: done ? kind : current ? `${kind}88` : 'rgba(255,255,255,.08)',
                ['--glow' as string]: kind,
                border: current ? `1px solid ${kind}` : '1px solid transparent',
              }}
            />
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-slate-500">
        <span>Gimnasios</span>
        <span>Alto Mando</span>
        <span>👑</span>
      </div>
    </div>
  );
}
