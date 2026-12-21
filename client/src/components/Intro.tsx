import { useState } from 'react';
import { Avatar } from './Avatar';
import { CharacterEditor } from './CharacterEditor';
import { useGame } from '../store/GameProvider';

/** Pantalla de inicio: la historia (te ha ganado un NPC) y la creación del personaje. */
export function Intro() {
  const { state: s, dispatch } = useGame();
  const [step, setStep] = useState(0);
  const rival = s.nemesis;

  const slides = [
    {
      kicker: 'Durante años',
      title: 'Eras el Campeón invicto.',
      body: 'Ocho gimnasios, el Alto Mando y tú al final del camino. Nadie llegaba.',
      art: <div className="text-8xl anim-float">🏆</div>,
    },
    {
      kicker: 'Hasta ayer',
      title: `${rival.name} te derrotó.`,
      body: 'Cruzó la Liga entera en un rato y te ganó en tu propio estadio, sin despeinarse. Lo vio todo el mundo.',
      art: <Avatar cfg={rival.avatar} size={150} className="anim-float" rounded={22} ring="#ef4444" />,
    },
    {
      kicker: 'Y ahora',
      title: '«Estoy harto de que me ganen tan fácil.»',
      body: 'Esto no va de ganar combates. Va de que nadie vuelva a pasarse tu Liga sin sufrir: más defensas, más trampas en el camino, equipos que se les queden cortos. Que les cueste horas, no minutos.',
      art: <div className="text-8xl anim-float">😤</div>,
    },
  ];

  if (step < slides.length) {
    const sl = slides[step];
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div key={step} className="card anim-fade w-full max-w-xl space-y-5 p-8 text-center">
          <div className="text-xs font-bold uppercase tracking-[0.3em] text-amber-300">{sl.kicker}</div>
          <div className="flex justify-center">{sl.art}</div>
          <h1 className="font-display text-3xl font-extrabold text-white">{sl.title}</h1>
          <p className="text-slate-300">{sl.body}</p>
          <div className="flex items-center justify-between pt-2">
            <div className="flex gap-1.5">
              {slides.map((_, i) => <span key={i} className={`h-2 w-6 rounded-full ${i === step ? 'bg-violet-400' : 'bg-white/15'}`} />)}
            </div>
            <div className="flex gap-2">
              <button className="btn btn-ghost" onClick={() => setStep(slides.length)}>Saltar</button>
              <button className="btn btn-gold" onClick={() => setStep(step + 1)}>Siguiente</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-4 p-4">
      <div className="text-center">
        <div className="text-xs font-bold uppercase tracking-[0.3em] text-amber-300">Tu momento</div>
        <h1 className="font-display text-3xl font-extrabold text-white">¿Quién va a defender la Liga?</h1>
        <p className="text-sm text-slate-400">Crea a tu Campeón. Podrás cambiar el aspecto cuando quieras.</p>
      </div>
      <CharacterEditor
        initialName=""
        initialLeague={s.leagueName}
        initialAvatar={s.player.avatar}
        submitLabel="Empezar a defender la Liga"
        onSubmit={(name, leagueName, avatar) => dispatch({ type: 'setProfile', name, leagueName, avatar })}
      />
    </div>
  );
}
