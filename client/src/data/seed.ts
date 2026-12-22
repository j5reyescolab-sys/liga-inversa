import { SAVE_VERSION } from '../domain/constants';
import type {
  Champion,
  Creature,
  CreatureType,
  EliteMember,
  GameState,
  Gym,
  Leader,
} from '../domain/types';
import { DEFAULT_AVATAR, HAIR_COLORS, OUTFIT_COLORS } from '../domain/avatar';
import { createChallenger } from '../engine/challengers';
import { CATALOG } from './catalog';

/** Criatura inicial a partir de su ficha de la Kuridex. */
const k = (n: number, no: number, level: number, xp: number): Creature => {
  const e = CATALOG.find((x) => x.no === no)!;
  return {
    id: `cr-${n}`,
    name: e.name,
    type: e.type,
    type2: e.type2,
    rarity: e.rarity,
    level,
    xp,
    stats: { ...e.stats },
    status: 'available',
    leaderId: null,
    trainingTicksLeft: 0,
    moves: [e.type],
    guardSegment: null,
    kuri: e.no,
  };
};

// 2 bichos por gimnasio (los 16 primeros) y 12 guardianes para los mini combates del camino.
const creatures: Creature[] = [
  k(1, 1, 12, 60), k(2, 2, 13, 90),
  k(3, 4, 12, 40), k(4, 5, 14, 70),
  k(5, 7, 13, 50), k(6, 8, 15, 30),
  k(7, 25, 14, 80), k(8, 26, 16, 60),
  k(9, 74, 15, 20), k(10, 75, 17, 90),
  k(11, 92, 16, 40), k(12, 93, 18, 70),
  k(13, 86, 17, 30), k(14, 87, 19, 50),
  k(15, 16, 18, 90), k(16, 17, 20, 60),
  k(17, 41, 10, 30), k(18, 63, 10, 20), k(19, 66, 11, 40), k(20, 35, 11, 10),
  k(21, 50, 12, 30), k(22, 19, 12, 50), k(23, 10, 12, 20), k(24, 23, 13, 60),
  k(25, 81, 13, 40), k(26, 58, 14, 30), k(27, 60, 14, 50), k(28, 69, 15, 20),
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
  { name: 'Kaela Ardent', title: 'Maestra de la Forja', gym: 'Forja Carmesí', type: 'fuego', level: 14, xp: 120, stats: [30, 32, 30], team: [3, 4], look: L(2, 15, 1) },
  { name: 'Nereo Alba', title: 'Capitán de Arrecife', gym: 'Arrecife Profundo', type: 'agua', level: 17, xp: 60, stats: [34, 32, 36], team: [5, 6], look: L(0, 200, 2) },
  { name: 'Volta Ruiz', title: 'Ingeniera del Rayo', gym: 'Central Relámpago', type: 'electrico', level: 19, xp: 150, stats: [38, 34, 34], team: [7, 8], look: L(3, 52, 3) },
  { name: 'Petra Basalto', title: 'Escaladora de Cumbres', gym: 'Cumbre Férrea', type: 'roca', level: 22, xp: 100, stats: [36, 44, 36], team: [9, 10], look: L(2, 30, 0) },
  { name: 'Noctis Vael', title: 'Vigía de la Cripta', gym: 'Cripta Umbría', type: 'fantasma', level: 24, xp: 180, stats: [46, 38, 40], team: [11, 12], look: L(1, 265, 1) },
  { name: 'Glacia Norden', title: 'Reina del Hielo', gym: 'Palacio Escarcha', type: 'hielo', level: 27, xp: 200, stats: [48, 42, 46], team: [13, 14], look: L(0, 190, 2) },
  { name: 'Zéfiro Alcón', title: 'Señor de los Vientos', gym: 'Atalaya Celeste', type: 'volador', level: 29, xp: 240, stats: [52, 46, 50], team: [15, 16], look: L(3, 170, 3) },
];

const gymLevels = [10, 12, 15, 17, 20, 22, 25, 27];
// Se empieza sin fortificar: cada refuerzo lo construyes tú.
const gymForts = [0, 0, 0, 0, 0, 0, 0, 0];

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
  { id: 'el-1', name: 'Morgana Cinereo', title: 'Alto Mando · Cenizas', type: 'fuego', level: 60, look: L(2, 5, 1), team: team([['Volcanor', 'fuego', 60], ['Canbrasor', 'fuego', 58], ['Galoparia', 'fuego', 57]]) },
  { id: 'el-2', name: 'Abel Tormenta', title: 'Alto Mando · Mareas', type: 'agua', level: 65, look: L(0, 210, 0), team: team([['Abisalor', 'agua', 65], ['Puñagua', 'agua', 63], ['Tentacularia', 'agua', 62]]) },
  { id: 'el-3', name: 'Isolda Ventisca', title: 'Alto Mando · Escarcha', type: 'hielo', level: 70, look: L(1, 195, 2), team: team([['Glacialia', 'hielo', 70], ['Perlalor', 'hielo', 68], ['Foquín', 'hielo', 67]]) },
  { id: 'el-4', name: 'Dorian Eclipse', title: 'Alto Mando · Sombras', type: 'fantasma', level: 75, look: L(3, 275, 3), team: team([['Fantasmalor', 'fantasma', 75], ['Sombralín', 'fantasma', 73], ['Gasín', 'fantasma', 72]]) },
];

const champion: Champion = {
  name: 'Tú, el Campeón',
  title: 'Campeón de la Liga',
  level: 80,
  xp: 0,
  team: team([
    ['Fénixor', 'fuego', 82],
    ['Abisalor', 'agua', 80],
    ['Selvario', 'planta', 80],
    ['Tormentis', 'electrico', 79],
    ['Glaciaris', 'hielo', 79],
    ['Celestior', 'dragon', 78],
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
    resources: { oro: 300, gemas: 0, honor: 0 },
    nextArrival: 0,
    purchaseCounter: 0,
    speedLevel: 1,
    aspirantSlots: 1,
    unlocks: ['gym-1:nivel', 'gym-1:kurimons', 'gym-1:ataques'],
    dex: { discovered: [], captured: [] },
    expedition: null,
    encounter: null,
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
  // Lo que ya tienes cuenta como capturado.
  state.dex.captured = [...new Set(state.creatures.map((c) => c.kuri!))];
  state.dex.discovered = [...state.dex.captured];
  // El primer aspirante es el tutorial: siempre gana, y de ahí salen tu primer oro y tu primera gema.
  const first = createChallenger(state, rng, 5);
  first.fated = true;
  first.title = 'Primer aspirante';
  state.challengers.push(first);
  state.log.push({
    id: 'log-0',
    ts: Date.now(),
    kind: 'sistema',
    text: 'Un aspirante llega a tu Liga. Míralo avanzar: cuando te supere, recibirás oro y tu primera gema para empezar a reforzarla.',
  });
  return state;
}
