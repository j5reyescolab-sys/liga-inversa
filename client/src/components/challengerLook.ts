import { avatarFromLook } from '../domain/avatar';
import type { AvatarConfig } from '../domain/avatar';
import type { Challenger } from '../domain/types';

const COLORS = ['#E24B4A', '#2563eb', '#c2410c', '#7c3aed', '#db2777', '#0f766e', '#0891b2', '#4f46e5', '#15803d', '#be123c'];

/** Color fijo de cada aspirante: no cambia cuando otro se marcha. */
export const challengerColor = (c: Challenger): string => COLORS[(Number(c.id.split('-')[1]) || 0) % COLORS.length];
export const challengerAvatar = (c: Challenger): AvatarConfig => avatarFromLook(c.look, challengerColor(c));
