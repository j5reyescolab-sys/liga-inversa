import { SAVE_VERSION } from '../domain/constants';
import type {
  Champion,
  Creature,
  CreatureType,
  EliteMember,
  GameState,
  Gym,
  Leader,
  Rarity,
} from '../domain/types';
import { DEFAULT_AVATAR, HAIR_COLORS, OUTFIT_COLORS } from '../domain/avatar';
import { createChallenger } from '../engine/challengers';

type StatsTuple = [number, number, number, number];

const c = (
  n: number,
  name: string,
  type: CreatureType,
  rarity: Rarity,
  level: number,
  xp: number,
  s: StatsTuple,
): Creature => ({
  id: `cr-${n}`,
  name,
  type,
  rarity,
  level,
  xp,
  stats: { hp: s[0], atk: s[1], def: s[2], spd: s[3] },
  status: 'available',
  leaderId: null,
  trainingTicksLeft: 0,
  moves: [type],
  guardSegment: null,
});

// 24 criaturas originales: 3 por tipo.
const creatures: Creature[] = [
  c(1, 'Hojarín', 'planta', 'comun', 9, 40, [62, 38, 40, 34]),
  c(2, 'Musgol', 'planta', 'rara', 11, 80, [78, 42, 52, 28]),
  c(3, 'Espinela', 'planta', 'epica', 7, 20, [66, 52, 38, 44]),
  c(4, 'Ascuar', 'fuego', 'comun', 10, 55, [58, 52, 34, 40]),
  c(5, 'Cenizor', 'fuego', 'rara', 12, 100, [70, 60, 40, 42]),
  c(6, 'Pirelio', 'fuego', 'legendaria', 6, 10, [72, 70, 46, 50]),
  c(7, 'Marejín', 'agua', 'comun', 11, 30, [66, 36, 44, 38]),
  c(8, 'Perlaq', 'agua', 'rara', 12, 70, [74, 44, 54, 36]),
  c(9, 'Abisalo', 'agua', 'epica', 8, 45, [84, 56, 48, 32]),
  c(10, 'Chispín', 'electrico', 'comun', 12, 90, [54, 46, 32, 58]),
  c(11, 'Voltaxo', 'electrico', 'rara', 13, 60, [62, 58, 38, 62]),
  c(12, 'Relampo', 'electrico', 'epica', 9, 15, [60, 64, 36, 70]),
  c(13, 'Pedregón', 'roca', 'comun', 13, 120, [80, 48, 66, 20]),
  c(14, 'Gravilo', 'roca', 'rara', 14, 50, [88, 54, 72, 22]),
  c(15, 'Cuarzol', 'roca', 'epica', 8, 35, [76, 50, 70, 26]),
  c(16, 'Umbrelo', 'fantasma', 'comun', 14, 110, [60, 56, 40, 52]),
  c(17, 'Noctáfago', 'fantasma', 'rara', 15, 85, [72, 66, 46, 54]),
  c(18, 'Velaris', 'fantasma', 'legendaria', 7, 25, [76, 74, 50, 60]),
  c(19, 'Escarcha', 'hielo', 'comun', 15, 140, [64, 50, 54, 40]),
  c(20, 'Glaciol', 'hielo', 'rara', 16, 95, [78, 56, 64, 36]),
  c(21, 'Nevisco', 'hielo', 'epica', 9, 30, [70, 58, 56, 44]),
  c(22, 'Brisel', 'volador', 'comun', 16, 150, [56, 48, 36, 66]),
  c(23, 'Cúmulo', 'volador', 'rara', 17, 120, [68, 54, 44, 72]),
  c(24, 'Ventarro', 'volador', 'epica', 10, 40, [64, 62, 40, 80]),
  c(25, 'Barrón', 'tierra', 'comun', 10, 30, [78, 46, 60, 24]),
  c(26, 'Pelusón', 'normal', 'comun', 9, 20, [70, 40, 42, 38]),
  c(27, 'Mentalix', 'psiquico', 'rara', 11, 60, [62, 58, 40, 56]),
  c(28, 'Puñarro', 'lucha', 'rara', 12, 45, [80, 64, 48, 36]),
  c(29, 'Brilluela', 'hada', 'epica', 9, 25, [66, 54, 52, 50]),
  c(30, 'Dracuno', 'dragon', 'legendaria', 8, 10, [82, 72, 56, 46]),
  c(31, 'Zumbélula', 'bicho', 'comun', 8, 35, [48, 42, 36, 60]),
  c(32, 'Ponzoñal', 'veneno', 'rara', 10, 50, [64, 52, 44, 48]),
  c(33, 'Tinieblo', 'siniestro', 'epica', 10, 40, [66, 66, 42, 58]),
  c(34, 'Ferrumbo', 'acero', 'rara', 12, 70, [78, 50, 76, 22]),
];

type Look = { skin: number; hair: number; style: number };
const L = (skin: number, hair: number, style: number): Look => ({ skin, hair, style });

interface LeaderSeed {
  name: string;
  title: string;
  gym: string;
  type: CreatureType;
  level: number;
  xp: number;
  stats: [number, number, number];
  team: [number, number];
  look: Look;
}

const leaderSeeds: LeaderSeed[] = [
  { name: 'Selva Armonte', title: 'Guardiana del Bosque', gym: 'Bosque Vivo', type: 'planta', level: 12, xp: 90, stats: [28, 30, 26], team: [1, 2], look: L(1, 130, 0) },
  { name: 'Kaela Ardent', title: 'Maestra de la Forja', gym: 'Forja Carmesí', type: 'fuego', level: 14, xp: 120, stats: [30, 32, 30], team: [4, 5], look: L(2, 15, 1) },
  { name: 'Nereo Alba', title: 'Capitán de Arrecife', gym: 'Arrecife Profundo', type: 'agua', level: 17, xp: 60, stats: [34, 32, 36], team: [7, 8], look: L(0, 200, 2) },
  { name: 'Volta Ruiz', title: 'Ingeniera del Rayo', gym: 'Central Relámpago', type: 'electrico', level: 19, xp: 150, stats: [38, 34, 34], team: [10, 11], look: L(3, 52, 3) },
  { name: 'Petra Basalto', title: 'Escaladora de Cumbres', gym: 'Cumbre Férrea', type: 'roca', level: 22, xp: 100, stats: [36, 44, 36], team: [13, 14], look: L(2, 30, 0) },
  { name: 'Noctis Vael', title: 'Vigía de la Cripta', gym: 'Cripta Umbría', type: 'fantasma', level: 24, xp: 180, stats: [46, 38, 40], team: [16, 17], look: L(1, 265, 1) },
  { name: 'Glacia Norden', title: 'Reina del Hielo', gym: 'Palacio Escarcha', type: 'hielo', level: 27, xp: 200, stats: [48, 42, 46], team: [19, 20], look: L(0, 190, 2) },
  { name: 'Zéfiro Alcón', title: 'Señor de los Vientos', gym: 'Atalaya Celeste', type: 'volador', level: 29, xp: 240, stats: [52, 46, 50], team: [22, 23], look: L(3, 170, 3) },
];

const gymLevels = [10, 12, 15, 17, 20, 22, 25, 27];
const gymForts = [0, 1, 1, 1, 2, 2, 2, 3];

const leaders: Leader[] = leaderSeeds.map((s, i) => ({
  id: `ld-${i + 1}`,
  name: s.name,
  title: s.title,
  specialty: s.type,
  level: s.level,
  xp: s.xp,
  stats: { estrategia: s.stats[0], resistencia: s.stats[1], carisma: s.stats[2] },
  creatureIds: s.team.map((n) => `cr-${n}`),
  gymId: `gym-${i + 1}`,
  look: s.look,
}));

const gyms: Gym[] = leaderSeeds.map((s, i) => ({
  id: `gym-${i + 1}`,
  number: i + 1,
  name: s.gym,
  type: s.type,
  level: gymLevels[i],
  fortification: gymForts[i],
  leaderId: `ld-${i + 1}`,
  specialization: null,
  teamSize: 3,
  defensesWon: 0,
  breaches: 0,
}));

for (const l of leaders) {
  for (const id of l.creatureIds) {
    const cr = creatures.find((x) => x.id === id)!;
    cr.status = 'assigned';
    cr.leaderId = l.id;
  }
}
// Una criatura ya está entrenando de inicio.
const trainee = creatures.find((x) => x.id === 'cr-3')!;
trainee.status = 'training';
trainee.trainingTicksLeft = 8;

// Mini combates de ruta: un guardián en cada tramo entre etapas (12), ya desde el inicio.
creatures
  .filter((x) => x.status === 'available')
  .slice(0, 12)
  .forEach((x, i) => {
    x.status = 'guarding';
    x.guardSegment = i + 1;
  });

const team = (rows: [string, CreatureType, number][]) =>
  rows.map(([name, type, level]) => ({ name, type, level }));

const elite: EliteMember[] = [
  { id: 'el-1', name: 'Morgana Cinereo', title: 'Alto Mando · Cenizas', type: 'fuego', level: 60, look: L(2, 5, 1), team: team([['Fénix Cenizo', 'fuego', 60], ['Brasagón', 'fuego', 58], ['Humaréa', 'fantasma', 57]]) },
  { id: 'el-2', name: 'Abel Tormenta', title: 'Alto Mando · Mareas', type: 'agua', level: 65, look: L(0, 210, 0), team: team([['Leviatán Menor', 'agua', 65], ['Rayamar', 'electrico', 63], ['Coralón', 'roca', 62]]) },
  { id: 'el-3', name: 'Isolda Ventisca', title: 'Alto Mando · Escarcha', type: 'hielo', level: 70, look: L(1, 195, 2), team: team([['Cristalis', 'hielo', 70], ['Aurisca', 'volador', 68], ['Yermo Blanco', 'roca', 67]]) },
  { id: 'el-4', name: 'Dorian Eclipse', title: 'Alto Mando · Sombras', type: 'fantasma', level: 75, look: L(3, 275, 3), team: team([['Penumbrax', 'fantasma', 75], ['Sudario', 'fantasma', 73], ['Réquiem Alado', 'volador', 72]]) },
];

const champion: Champion = {
  name: 'Tú, el Campeón',
  title: 'Campeón de la Liga',
  level: 80,
  xp: 0,
  team: team([
    ['Solarion', 'fuego', 82],
    ['Leviatán Alba', 'agua', 80],
    ['Titán Roble', 'planta', 80],
    ['Tempestra', 'volador', 79],
    ['Eclipsa', 'fantasma', 79],
    ['Cristalix', 'hielo', 78],
  ]),
};

export function createInitialState(rng: () => number = Math.random): GameState {
  const state: GameState = {
    version: SAVE_VERSION,
    leagueName: 'Liga Aurora',
    player: { name: 'Campeón', avatar: structuredClone(DEFAULT_AVATAR) },
    nemesis: {
      name: 'Rael el Imparable',
      avatar: { ...DEFAULT_AVATAR, skin: 3, hairStyle: 8, hairColor: HAIR_COLORS[8], eyeStyle: 3, eyeColor: '#d97706', brows: 1, mouth: 3, outfit: 6, outfitColor: OUTFIT_COLORS[0], head: 0, face: 2, neck: 1, bg: '#7f1d1d' },
    },
    introDone: false,
    resources: { gemas: 0, honor: 0 },
    nextArrival: 0,
    purchaseCounter: 0,
    speedLevel: 1,
    pendingReward: null,
    // Solo empiezas con los bichos que ya defienden gimnasios y caminos; el resto se compra.
    creatures: structuredClone(creatures.filter((c) => c.status === 'assigned' || c.status === 'guarding')),
    leaders: structuredClone(leaders),
    gyms: structuredClone(gyms),
    elite: structuredClone(elite),
    champion: structuredClone(champion),
    challengers: [],
    log: [],
    battles: [],
    tick: 0,
    logCounter: 0,
    challengerCounter: 0,
    lastSavedAt: Date.now(),
    totals: { defensesWon: 0, leagueBreaches: 0, challengersDefeated: 0, clearTicksTotal: 0, fastestClear: null },
  };
  // El primer aspirante es el tutorial: siempre gana, y de ahí salen tus primeras gemas.
  const first = createChallenger(state, rng, 5);
  first.fated = true;
  first.title = 'Primer aspirante';
  state.challengers.push(first);
  state.log.push({
    id: 'log-0',
    ts: Date.now(),
    kind: 'sistema',
    text: 'Un aspirante llega a tu Liga. Míralo avanzar: cuando te supere, recibirás gemas para empezar a reforzarla.',
  });
  return state;
}
