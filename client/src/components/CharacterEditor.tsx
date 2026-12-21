import { useState } from 'react';
import {
  BG_COLORS, BROW_STYLES, EYE_COLORS, EYE_STYLES, FACE_ITEMS, HAIR_COLORS, HAIR_STYLES, HEAD_ITEMS, MOUTHS,
  NECK_ITEMS, OUTFITS, OUTFIT_COLORS, SKINS, randomAvatar,
} from '../domain/avatar';
import type { AvatarConfig } from '../domain/avatar';
import { Avatar } from './Avatar';

type Tab = 'piel' | 'pelo' | 'ojos' | 'boca' | 'ropa' | 'extras' | 'fondo';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'piel', label: 'Piel', icon: '🖐️' },
  { id: 'pelo', label: 'Pelo', icon: '💇' },
  { id: 'ojos', label: 'Ojos', icon: '👁️' },
  { id: 'boca', label: 'Boca', icon: '👄' },
  { id: 'ropa', label: 'Ropa', icon: '👕' },
  { id: 'extras', label: 'Accesorios', icon: '🕶️' },
  { id: 'fondo', label: 'Fondo', icon: '🎨' },
];

function Swatches({ colors, value, onPick }: { colors: string[]; value: string; onPick: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {colors.map((c) => (
        <button
          key={c}
          aria-label={c}
          onClick={() => onPick(c)}
          className="h-8 w-8 rounded-full transition hover:scale-110"
          style={{ background: c, border: value === c ? '3px solid #fff' : '2px solid rgba(255,255,255,.2)', boxShadow: value === c ? '0 0 0 2px #7c5cff' : 'none' }}
        />
      ))}
    </div>
  );
}

/** Rejilla de opciones con vista previa: cada celda muestra al personaje con esa opción puesta. */
function Options({ labels, cfg, field, onPick }: { labels: string[]; cfg: AvatarConfig; field: keyof AvatarConfig; onPick: (i: number) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {labels.map((l, i) => (
        <button
          key={l}
          onClick={() => onPick(i)}
          className={`flex flex-col items-center rounded-xl p-1.5 text-[11px] font-bold transition hover:bg-white/10 ${cfg[field] === i ? 'bg-violet-500/25 ring-2 ring-violet-400' : 'bg-white/5'}`}
        >
          <Avatar cfg={{ ...cfg, [field]: i }} size={54} square rounded={12} />
          <span className="mt-1 text-slate-300">{l}</span>
        </button>
      ))}
    </div>
  );
}

const H = ({ children }: { children: string }) => <div className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-wide text-slate-400 first:mt-0">{children}</div>;

export function CharacterEditor({
  initialName,
  initialLeague,
  initialAvatar,
  submitLabel,
  onSubmit,
}: {
  initialName: string;
  initialLeague: string;
  initialAvatar: AvatarConfig;
  submitLabel: string;
  onSubmit: (name: string, league: string, avatar: AvatarConfig) => void;
}) {
  const [cfg, setCfg] = useState<AvatarConfig>(initialAvatar);
  const [name, setName] = useState(initialName);
  const [league, setLeague] = useState(initialLeague);
  const [tab, setTab] = useState<Tab>('piel');
  const [error, setError] = useState('');
  const set = <K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) => setCfg((c) => ({ ...c, [k]: v }));

  const submit = () => {
    if (!name.trim()) {
      setError('Ponle un nombre a tu Campeón.');
      return;
    }
    onSubmit(name, league, cfg);
  };

  return (
    <div className="grid gap-5 md:grid-cols-[260px_1fr]">
      <div className="space-y-3">
        <div className="card flex justify-center p-4">
          <Avatar cfg={cfg} size={190} className="anim-float" rounded={20} />
        </div>
        <button className="btn btn-ghost w-full" onClick={() => setCfg(randomAvatar())}>🎲 Aleatorio</button>
        <label className="block text-xs font-bold text-slate-400">
          Tu nombre
          <input
            data-share-edit="nombre-campeon"
            value={name}
            maxLength={24}
            onChange={(e) => { setName(e.target.value); setError(''); }}
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-violet-400"
            placeholder="Cómo te llaman"
          />
        </label>
        <label className="block text-xs font-bold text-slate-400">
          Nombre de la Liga
          <input
            data-share-edit="nombre-liga"
            value={league}
            maxLength={28}
            onChange={(e) => setLeague(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-violet-400"
          />
        </label>
        {error && <p className="text-xs text-red-400">{error}</p>}
        <button className="btn btn-gold w-full !py-3" onClick={submit}>{submitLabel}</button>
      </div>

      <div className="card p-3">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${tab === t.id ? 'bg-violet-500 text-white' : 'bg-white/5 text-slate-400 hover:text-white'}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <div className="max-h-[420px] overflow-y-auto pr-1">
          {tab === 'piel' && (<><H>Tono de piel</H><div className="flex flex-wrap gap-2">{SKINS.map((c, i) => (
            <button key={c} aria-label={`piel ${i + 1}`} onClick={() => set('skin', i)} className="h-10 w-10 rounded-full transition hover:scale-110" style={{ background: c, border: cfg.skin === i ? '3px solid #fff' : '2px solid rgba(255,255,255,.2)', boxShadow: cfg.skin === i ? '0 0 0 2px #7c5cff' : 'none' }} />
          ))}</div></>)}
          {tab === 'pelo' && (<><H>Peinado</H><Options labels={HAIR_STYLES} cfg={cfg} field="hairStyle" onPick={(i) => set('hairStyle', i)} /><H>Color de pelo</H><Swatches colors={HAIR_COLORS} value={cfg.hairColor} onPick={(c) => set('hairColor', c)} /></>)}
          {tab === 'ojos' && (<><H>Forma de ojos</H><Options labels={EYE_STYLES} cfg={cfg} field="eyeStyle" onPick={(i) => set('eyeStyle', i)} /><H>Color de ojos</H><Swatches colors={EYE_COLORS} value={cfg.eyeColor} onPick={(c) => set('eyeColor', c)} /><H>Cejas</H><Options labels={BROW_STYLES} cfg={cfg} field="brows" onPick={(i) => set('brows', i)} /></>)}
          {tab === 'boca' && (<><H>Expresión</H><Options labels={MOUTHS} cfg={cfg} field="mouth" onPick={(i) => set('mouth', i)} /></>)}
          {tab === 'ropa' && (<><H>Prenda</H><Options labels={OUTFITS} cfg={cfg} field="outfit" onPick={(i) => set('outfit', i)} /><H>Color de la ropa</H><Swatches colors={OUTFIT_COLORS} value={cfg.outfitColor} onPick={(c) => set('outfitColor', c)} /></>)}
          {tab === 'extras' && (<><H>Cabeza</H><Options labels={HEAD_ITEMS} cfg={cfg} field="head" onPick={(i) => set('head', i)} /><H>Cara</H><Options labels={FACE_ITEMS} cfg={cfg} field="face" onPick={(i) => set('face', i)} /><H>Cuello</H><Options labels={NECK_ITEMS} cfg={cfg} field="neck" onPick={(i) => set('neck', i)} /></>)}
          {tab === 'fondo' && (<><H>Color de fondo</H><Swatches colors={BG_COLORS} value={cfg.bg} onPick={(c) => set('bg', c)} /></>)}
        </div>
      </div>
    </div>
  );
}
