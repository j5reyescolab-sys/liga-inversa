// Función de cada especie en combate. Todo es dato: cambiar un reparto o un efecto no toca el motor.
import type { Stats } from '../domain/types';

export type Role = 'resistente' | 'ofensivo' | 'veloz' | 'defensivo' | 'tactico';

export interface RoleInfo {
  icon: string;
  label: string;
  effect: string;
  /** Multiplicadores sobre las estadísticas en combate. */
  mods: Partial<Record<keyof Stats, number>>;
  /** Multiplicador extra de sus golpes súper eficaces. */
  superBonus?: number;
}

export const ROLES: Record<Role, RoleInfo> = {
  resistente: { icon: '❤️', label: 'Resistente', effect: '+12% de PS: aguanta combates largos', mods: { hp: 1.12 } },
  ofensivo: { icon: '💥', label: 'Ofensivo', effect: '+8% de ataque y ataque especial', mods: { atk: 1.08, sat: 1.08 } },
  veloz: { icon: '💨', label: 'Veloz', effect: '+20% de velocidad: esquiva más', mods: { spd: 1.2 } },
  defensivo: { icon: '🛡️', label: 'Defensivo', effect: '+10% de defensa y defensa especial', mods: { def: 1.1, sdf: 1.1 } },
  tactico: { icon: '🎯', label: 'Especialista', effect: 'Sus golpes súper eficaces hacen un 20% más', mods: {}, superBonus: 1.2 },
};

/** Excepciones decididas a mano (número de Kuridex → función). El resto sale de sus estadísticas. */
const OVERRIDES: Record<number, Role> = {};

export function roleOf(no: number, s: Stats): Role {
  if (OVERRIDES[no]) return OVERRIDES[no];
  const avg = (s.hp + s.atk + s.def + s.spd + s.sat + s.sdf) / 6;
  const scores: [Role, number][] = [
    ['resistente', s.hp / avg - 0.2],
    ['ofensivo', Math.max(s.atk, s.sat) / avg],
    ['veloz', s.spd / avg],
    ['defensivo', (s.def + s.sdf) / 2 / avg + 0.04],
  ];
  scores.sort((a, b) => b[1] - a[1]);
  return scores[0][1] < 1.1 ? 'tactico' : scores[0][0];
}
