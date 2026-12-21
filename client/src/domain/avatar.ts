// Personaje personalizable. Todo son índices y colores: JSON puro, listo para guardar en servidor.

export interface AvatarConfig {
  skin: number;
  hairStyle: number;
  /** Color CSS (hex o hsl). */
  hairColor: string;
  eyeStyle: number;
  eyeColor: string;
  brows: number;
  mouth: number;
  outfit: number;
  outfitColor: string;
  head: number;
  face: number;
  neck: number;
  bg: string;
}

export interface PlayerProfile {
  name: string;
  avatar: AvatarConfig;
}

export const SKINS = ['#fde0c8', '#f2c9a0', '#d9a066', '#b9794a', '#8a5a3b', '#5b3a29'];
export const HAIR_COLORS = ['#1f1a17', '#4a2e1f', '#7b4b2a', '#d9b45b', '#b5441f', '#9aa0a6', '#ececec', '#3b82f6', '#ec4899', '#22c55e', '#8b5cf6'];
export const EYE_COLORS = ['#5b3a1e', '#14142b', '#3b82f6', '#22a06b', '#78808c', '#d97706', '#8b5cf6'];
export const OUTFIT_COLORS = ['#e24b4a', '#f59e0b', '#facc15', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#374151', '#f3f4f6'];
export const BG_COLORS = ['#312e81', '#1e3a8a', '#134e4a', '#14532d', '#78350f', '#7f1d1d', '#581c87', '#1f2937'];

export const HAIR_STYLES = ['Calvo', 'Corto', 'Largo liso', 'Coleta', 'Moño', 'Rizado', 'Puntas', 'Media melena', 'Cresta'];
export const EYE_STYLES = ['Redondos', 'Almendrados', 'Grandes', 'Serios', 'Felices'];
export const BROW_STYLES = ['Normales', 'Gruesas', 'Arqueadas'];
export const MOUTHS = ['Sonrisa', 'Neutra', 'Risa', 'Ladeada', 'Ceño'];
export const OUTFITS = ['Camiseta', 'Uniforme', 'Capucha', 'Traje', 'Armadura', 'Abrigo', 'Deportiva'];
export const HEAD_ITEMS = ['Nada', 'Gorra', 'Gorro', 'Sombrero', 'Diadema', 'Corona', 'Auriculares'];
export const FACE_ITEMS = ['Nada', 'Gafas', 'Gafas de sol', 'Parche', 'Pecas', 'Cicatriz'];
export const NECK_ITEMS = ['Nada', 'Bufanda', 'Medalla', 'Pajarita', 'Capa'];

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: 1,
  hairStyle: 1,
  hairColor: HAIR_COLORS[1],
  eyeStyle: 0,
  eyeColor: EYE_COLORS[0],
  brows: 0,
  mouth: 0,
  outfit: 1,
  outfitColor: OUTFIT_COLORS[5],
  head: 0,
  face: 0,
  neck: 4,
  bg: BG_COLORS[0],
};

const pick = <T,>(a: T[], rng: () => number): T => a[Math.floor(rng() * a.length)];
const idx = (n: number, rng: () => number) => Math.floor(rng() * n);

export function randomAvatar(rng: () => number = Math.random): AvatarConfig {
  return {
    skin: idx(SKINS.length, rng),
    hairStyle: idx(HAIR_STYLES.length, rng),
    hairColor: pick(HAIR_COLORS, rng),
    eyeStyle: idx(EYE_STYLES.length, rng),
    eyeColor: pick(EYE_COLORS, rng),
    brows: idx(BROW_STYLES.length, rng),
    mouth: idx(MOUTHS.length, rng),
    outfit: idx(OUTFITS.length, rng),
    outfitColor: pick(OUTFIT_COLORS, rng),
    head: rng() < 0.5 ? 0 : idx(HEAD_ITEMS.length, rng),
    face: rng() < 0.5 ? 0 : idx(FACE_ITEMS.length, rng),
    neck: rng() < 0.5 ? 0 : idx(NECK_ITEMS.length, rng),
    bg: pick(BG_COLORS, rng),
  };
}

/** Avatar derivado de los parámetros sencillos que usan líderes y aspirantes. */
export function avatarFromLook(look: { skin: number; hair: number; style: number }, color: string): AvatarConfig {
  const hairStyles = [1, 2, 7, 6];
  return {
    skin: [1, 2, 3, 4][look.skin % 4],
    hairStyle: hairStyles[look.style % 4],
    hairColor: `hsl(${look.hair} 55% 38%)`,
    eyeStyle: look.hair % 5,
    eyeColor: EYE_COLORS[look.hair % EYE_COLORS.length],
    brows: look.skin % 3,
    mouth: (look.hair + look.skin) % 4,
    outfit: (look.hair + look.style) % OUTFITS.length,
    outfitColor: color,
    head: 0,
    face: look.style === 3 ? 1 : 0,
    neck: 0,
    bg: '#1b1f3b',
  };
}
