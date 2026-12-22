// Explorar, encontrar y capturar. Muta una copia del estado (ver reducer).
import { CATALOG, newCreatureFrom } from '../data/catalog';
import { zoneById } from '../data/zones';
import { MAX_BAIT, ENCOUNTER_TURNS, baitCost, catchChance, pickEncounter, zoneOpen } from '../domain/dex';
import type { GameState } from '../domain/types';
import { pushLog } from './log';

export function explore(s: GameState, zoneId: string): boolean {
  const z = zoneById(zoneId);
  if (!z || s.expedition || s.encounter || !zoneOpen(s, z) || s.resources.oro < z.cost) return false;
  s.resources.oro -= z.cost;
  s.expedition = { zoneId, ticksLeft: z.ticks };
  return true;
}

export function tickExpedition(s: GameState, rng: () => number): void {
  const x = s.expedition;
  if (!x || --x.ticksLeft > 0) return;
  s.expedition = null;
  const z = zoneById(x.zoneId);
  if (!z) return;
  const wild = pickEncounter(z, rng);
  if (!s.dex.discovered.includes(wild.no)) s.dex.discovered.push(wild.no);
  s.encounter = { no: wild.no, zoneId: z.id, turns: ENCOUNTER_TURNS, bait: 0, companionId: null, note: `¡Un ${wild.name} salvaje en ${z.name}!` };
  pushLog(s, 'sistema', `Tu exploración en ${z.name} encuentra un ${wild.name}.`);
}

export function setCompanion(s: GameState, creatureId: string | null): boolean {
  if (!s.encounter) return false;
  if (creatureId && !s.creatures.some((c) => c.id === creatureId && c.status === 'available')) return false;
  s.encounter.companionId = creatureId;
  return true;
}

export function bait(s: GameState): boolean {
  const enc = s.encounter;
  const z = enc && zoneById(enc.zoneId);
  if (!enc || !z || enc.bait >= MAX_BAIT || s.resources.oro < baitCost(z)) return false;
  s.resources.oro -= baitCost(z);
  enc.bait += 1;
  enc.note = 'Se acerca a comer el cebo y baja la guardia.';
  return true;
}

export function throwOrb(s: GameState, rng: () => number): boolean {
  const enc = s.encounter;
  if (!enc) return false;
  const wild = CATALOG.find((e) => e.no === enc.no)!;
  if (rng() < catchChance(s)) {
    const z = zoneById(enc.zoneId)!;
    s.purchaseCounter += 1;
    const cr = newCreatureFrom(wild, `cr-b${s.purchaseCounter}`);
    // Sube hasta el nivel de la zona con el mismo crecimiento que un Kurimon entrenado.
    for (; cr.level < z.level; cr.level++) for (const k of Object.keys(cr.stats) as (keyof typeof cr.stats)[]) cr.stats[k] += Math.ceil(cr.stats[k] * 0.02);
    s.creatures.push(cr);
    if (!s.dex.captured.includes(wild.no)) s.dex.captured.push(wild.no);
    s.encounter = null;
    pushLog(s, 'mejora', `¡Has capturado a ${wild.name}!`);
    return true;
  }
  enc.turns -= 1;
  if (enc.turns <= 0) {
    s.encounter = null;
    pushLog(s, 'sistema', `${wild.name} se ha escapado.`);
  } else enc.note = `Se ha soltado del orbe. Te ${enc.turns === 1 ? 'queda 1 intento' : `quedan ${enc.turns} intentos`}.`;
  return true;
}

export function leaveEncounter(s: GameState): boolean {
  if (!s.encounter) return false;
  s.encounter = null;
  return true;
}
