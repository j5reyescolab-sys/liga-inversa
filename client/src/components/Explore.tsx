import { useState } from 'react';
import { CreatureArt } from './art';
import { CreaturePicker } from './CreatureDetail';
import { ZoneScene } from './ZoneScene';
import { Drawer, ProgressBar, RarityBadge, TypeBadges } from './ui';
import { CATALOG } from '../data/catalog';
import { ZONES, zoneById } from '../data/zones';
import type { Zone } from '../data/zones';
import { DEX_META, MAX_BAIT, appearance, baitCost, catchChance, dexState, zoneOpen, zoneProgress, zoneRequirement } from '../domain/dex';
import { useGame } from '../store/GameProvider';

/** El encuentro con un Kurimon salvaje: elegir acompañante, poner cebo y lanzar el orbe. */
function Encounter() {
  const { state: s, dispatch } = useGame();
  const [picking, setPicking] = useState(false);
  const enc = s.encounter;
  if (!enc) return null;
  const e = CATALOG.find((x) => x.no === enc.no)!;
  const z = zoneById(enc.zoneId)!;
  const mate = s.creatures.find((c) => c.id === enc.companionId);
  const chance = catchChance(s);
  return (
    <section className="card mb-4 p-4 text-center" style={{ border: '1px solid rgba(251,191,36,.6)' }}>
      <div className="text-sm font-bold text-amber-300">{enc.note}</div>
      <CreatureArt id={e.id} type={e.type} name={e.name} size={140} className="anim-float mx-auto" />
      <div className="font-display text-xl font-extrabold text-white">{e.name}</div>
      <div className="mt-1 flex justify-center gap-2"><TypeBadges type={e.type} type2={e.type2} /><RarityBadge rarity={e.rarity} /></div>
      <div className="mx-auto mt-3 max-w-xs">
        <ProgressBar value={chance} max={1} color="#4ade80" label={<><span>Probabilidad de captura</span><b>{Math.round(chance * 100)}%</b></>} />
        <div className="mt-1 text-xs text-slate-400">Intentos: {'🔵'.repeat(enc.turns)}</div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="btn btn-gold col-span-2" onClick={() => dispatch({ type: 'throwOrb' })}>🔵 Lanzar orbe</button>
        <button className="btn" disabled={enc.bait >= MAX_BAIT || s.resources.oro < baitCost(z)} onClick={() => dispatch({ type: 'bait' })}>🍖 Cebo · 🪙 {baitCost(z)}</button>
        <button className="btn" onClick={() => setPicking(true)}>🤝 {mate ? mate.name : 'Acompañante'}</button>
        <button className="btn btn-ghost col-span-2" onClick={() => dispatch({ type: 'leaveEncounter' })}>Dejarlo marchar</button>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">Un acompañante de tu colección con buen nivel y ventaja de tipo facilita la captura.</p>
      <Drawer open={picking} onClose={() => setPicking(false)}>
        <h2 className="mb-2 font-display text-xl font-extrabold text-white">¿Quién te acompaña?</h2>
        <CreaturePicker s={s} onPick={(c) => { dispatch({ type: 'companion', creatureId: c.id }); setPicking(false); }} />
      </Drawer>
    </section>
  );
}

export function Explore({ zoneId }: { zoneId: string | null }) {
  const { state: s, dispatch } = useGame();
  const [openId, setOpenId] = useState<string | null>(zoneId);
  const open = openId ? zoneById(openId) : undefined;
  const busy = !!s.expedition || !!s.encounter;
  const running = s.expedition && zoneById(s.expedition.zoneId);

  const button = (z: Zone) => (
    <button className="btn w-full" disabled={busy || !zoneOpen(s, z) || s.resources.oro < z.cost} onClick={() => { dispatch({ type: 'explore', zoneId: z.id }); setOpenId(null); }}>
      🧭 Explorar · 🪙 {z.cost} · {z.ticks * 2} s
    </button>
  );

  return (
    <div>
      <Encounter />
      {running && s.expedition && (
        <section className="card mb-4 p-4">
          <ProgressBar value={running.ticks - s.expedition.ticksLeft} max={running.ticks} color="#60a5fa" label={<><span>🧭 Explorando {running.name}…</span><b>{s.expedition.ticksLeft * 2} s</b></>} />
        </section>
      )}
      <p className="mb-3 text-sm text-slate-400">Cada Kurimon vive en una zona. Para conseguirlo la primera vez hay que encontrarlo y capturarlo. Las zonas se abren a la vez que los gimnasios.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ZONES.map((z) => {
          const isOpen = zoneOpen(s, z);
          const list = appearance(z);
          const got = list.filter((x) => s.dex.captured.includes(x.e.no)).length;
          return (
            <div key={z.id} className="card card-hover overflow-hidden" onClick={() => setOpenId(z.id)}>
              <ZoneScene z={z} locked={!isOpen} />
              <div className="p-3">
                <div className="flex justify-between gap-2"><b className="font-display text-white">{z.name}</b><span className="text-[11px] text-amber-300">{'★'.repeat(Math.ceil(z.tier / 2))}</span></div>
                <div className="text-[11px] text-slate-400">{z.env} · Nv. {z.level} · capturados {got}/{list.length}</div>
                <div className="mt-1 text-[11px]" style={{ color: isOpen ? '#4ade80' : '#94a3b8' }}>{isOpen ? '● Abierta' : `🔒 ${zoneRequirement(z)} · ${zoneProgress(s, z)}`}</div>
              </div>
            </div>
          );
        })}
      </div>

      <Drawer open={!!open} onClose={() => setOpenId(null)}>
        {open && (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl"><ZoneScene z={open} locked={!zoneOpen(s, open)} /></div>
            <h2 className="font-display text-2xl font-extrabold text-white">{open.name}</h2>
            <p className="text-sm text-slate-300">{open.desc}</p>
            <div className="text-xs text-slate-400">{open.env} · dificultad {open.tier}/9 · lo capturado llega a nivel {open.level}</div>
            {zoneOpen(s, open) ? button(open) : <div className="rounded-lg border border-dashed border-white/15 p-3 text-xs text-slate-400">🔒 {zoneRequirement(open)} · llevas {zoneProgress(s, open)}</div>}
            {busy && <p className="text-xs text-amber-300">Termina primero la exploración o el encuentro en curso.</p>}
            <div className="space-y-1.5">
              {appearance(open).sort((a, b) => b.p - a.p).map(({ e, p }) => {
                const st = dexState(s, e.no);
                const known = st === 'capturado' || st === 'descubierto';
                return (
                  <div key={e.id} className="flex items-center gap-3 rounded-lg bg-white/5 p-2">
                    <span style={{ filter: st === 'capturado' ? undefined : known ? 'grayscale(1)' : 'brightness(0) invert(.25)' }}><CreatureArt id={e.id} type={e.type} name={e.name} size={40} bare /></span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white">{known ? e.name : '???'}</div>
                      <div className="text-[10px]" style={{ color: DEX_META[st].color }}>{DEX_META[st].label}</div>
                    </div>
                    <RarityBadge rarity={e.rarity} />
                    <b className="w-10 text-right text-xs text-slate-400">{p < 0.01 ? '<1' : Math.round(p * 100)}%</b>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
