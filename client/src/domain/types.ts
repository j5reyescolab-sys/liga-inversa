import type { AvatarConfig, PlayerProfile } from './avatar';
import type { BattleReport } from './battle';

// Modelo de dominio. Todo el estado del juego es JSON serializable:
// así se puede guardar en localStorage hoy y en PostgreSQL mañana.

export type CreatureType =
  | 'normal'
  | 'fuego'
  | 'agua'
  | 'planta'
  | 'electrico'
  | 'hielo'
  | 'lucha'
  | 'veneno'
  | 'tierra'
  | 'volador'
  | 'psiquico'
  | 'bicho'
  | 'roca'
  | 'fantasma'
  | 'dragon'
  | 'siniestro'
  | 'acero'
  | 'hada';

export type Rarity = 'comun' | 'rara' | 'epica' | 'legendaria';

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  /** Ataque y defensa especiales. */
  sat: number;
  sdf: number;
}

export type CreatureStatus = 'available' | 'training' | 'assigned' | 'guarding';

export interface Creature {
  id: string;
  name: string;
  type: CreatureType;
  /** Segundo tipo (solo las evoluciones y los Kurimons únicos pueden tenerlo). */
  type2?: CreatureType;
  rarity: Rarity;
  level: number;
  xp: number;
  /** Estadísticas actuales (las base son las de su especie). */
  stats: Stats;
  /** Veces que se ha entrenado cada estadística. */
  training?: Partial<Record<keyof Stats, number>>;
  status: CreatureStatus;
  leaderId: string | null;
  trainingTicksLeft: number;
  /** Tramo del camino que vigila (1-12 = camino hacia la etapa N), si es guardián. */
  guardSegment: number | null;
  /** Número en la Kuridex (001-100), si es un Kurimon. */
  kuri?: number;
  /** Tipos de sus ataques. El primero es innato (su propio tipo); el resto se enseñan. */
  moves: CreatureType[];
}

export type LeaderStatKey = 'estrategia' | 'resistencia' | 'carisma';

export interface Leader {
  id: string;
  name: string;
  title: string;
  specialty: CreatureType;
  level: number;
  xp: number;
  stats: Record<LeaderStatKey, number>;
  creatureIds: string[];
  gymId: string;
  /** Parámetros del retrato provisional generado. */
  look: { skin: number; hair: number; style: number };
}

export interface Gym {
  id: string;
  number: number;
  name: string;
  type: CreatureType;
  level: number;
  /** Nivel de fortificación (mejora defensiva). */
  fortification: number;
  leaderId: string;
  /** Preparado para futuras especializaciones. */
  specialization: string | null;
  /** Huecos del equipo defensivo (3 base, ampliable). */
  teamSize: number;
  defensesWon: number;
  breaches: number;
}

export interface EliteTeamMember {
  name: string;
  type: CreatureType;
  level: number;
}

export interface EliteMember {
  id: string;
  name: string;
  title: string;
  type: CreatureType;
  level: number;
  team: EliteTeamMember[];
  look: { skin: number; hair: number; style: number };
}

export interface Champion {
  name: string;
  title: string;
  level: number;
  xp: number;
  team: EliteTeamMember[];
}

export interface ChallengerCreature {
  /** Especie del catálogo de la que sale (sus estadísticas base). */
  speciesId: string;
  name: string;
  type: CreatureType;
  type2?: CreatureType;
  level: number;
}

export type ChallengerStatus = 'avanzando' | 'combatiendo' | 'recuperando' | 'adaptando' | 'cruzando';

export interface Challenger {
  id: string;
  name: string;
  title: string;
  difficulty: number;
  look: { skin: number; hair: number; style: number };
  team: ChallengerCreature[];
  /** 0-7 gimnasios, 8-11 Alto Mando, 12 Campeón. */
  stage: number;
  maxStage: number;
  status: ChallengerStatus;
  statusTicks: number;
  ticksActive: number;
  attempts: number;
  defeats: number;
  /** Aspirante del tutorial: siempre gana, para que recibas tus primeras gemas. */
  fated: boolean;
  /** Cuánto de bueno es entre los de su dificultad (0.92-1.08), fijo. */
  skill: number;
  /** Bichos entre los que puede elegir su equipo; crece al cambiar de región. */
  pool: string[];
  /** Firma de la defensa que ya estudió; si cambia, vuelve a adaptarse. */
  scoutSig: string;
  /** Último tramo del camino ya cruzado (igual a `stage` = no hay tramo pendiente). */
  crossed: number;
  /** Fortificaciones ya superadas del gimnasio que tiene delante. */
  fort?: number;
}

export type LogKind = 'defensa' | 'derrota' | 'avance' | 'mejora' | 'liga' | 'sistema';

export interface LogEntry {
  id: string;
  ts: number;
  kind: LogKind;
  text: string;
}

export interface Resources {
  /** Para mejorar y comprar. */
  oro: number;
  /** Escasas: abren posibilidades nuevas. Cuanto más aguanta tu Liga, más recibes. */
  gemas: number;
  honor: number;
}

export interface Nemesis {
  name: string;
  avatar: AvatarConfig;
}

export interface GameState {
  version: number;
  leagueName: string;
  /** Tú: nombre y aspecto. */
  player: PlayerProfile;
  /** El aspirante que te derrotó antes de empezar. */
  nemesis: Nemesis;
  /** false hasta terminar la intro y crear el personaje. */
  introDone: boolean;
  /** Ciclos hasta que llegue el siguiente aspirante (0 = ninguno esperando). */
  nextArrival: number;
  /** Para dar identificadores a los bichos comprados. */
  purchaseCounter: number;
  /** Velocidad máxima desbloqueada con gemas (1, 3 u 8). */
  speedLevel: number;
  /** Aspirantes que pueden estar a la vez (mejora comprada, de 1 a 5). */
  aspirantSlots: number;
  /** Posibilidades ya abiertas con gemas (ver UNLOCK en constants). */
  unlocks: string[];
  /** Kuridex: números descubiertos y capturados. */
  dex: { discovered: number[]; captured: number[] };
  /** Exploración en marcha (solo una a la vez). */
  expedition: { zoneId: string; ticksLeft: number } | null;
  /** Kurimon salvaje esperando a que intentes capturarlo. */
  encounter: { no: number; zoneId: string; turns: number; bait: number; companionId: string | null; note: string } | null;
  /** Premio por mostrar al jugador. */
  pendingReward: Reward | null;
  resources: Resources;
  creatures: Creature[];
  leaders: Leader[];
  gyms: Gym[];
  elite: EliteMember[];
  champion: Champion;
  challengers: Challenger[];
  log: LogEntry[];
  /** Últimos combates, para poder verlos. */
  battles: BattleReport[];
  tick: number;
  logCounter: number;
  challengerCounter: number;
  lastSavedAt: number;
  totals: {
    defensesWon: number;
    leagueBreaches: number;
    challengersDefeated: number;
    /** Suma de ciclos que tardaron los aspirantes que superaron la Liga. */
    clearTicksTotal: number;
    /** Menor número de ciclos en que un aspirante superó la Liga. */
    fastestClear: number | null;
  };
}

export interface Cost {
  oro?: number;
  gemas?: number;
}

/** Premio por la visita de un aspirante, pendiente de enseñar al jugador. */
export interface Reward {
  challenger: string;
  oro: number;
  kind: 'clear' | 'giveup';
  gemas: number;
  /** Ciclos que tardó el aspirante (solo si superó la Liga). */
  ticks: number;
  /** Avisos de novedades con esta superación. */
  unlocked: string[];
}

export type GameAction =
  | { type: 'assign'; creatureId: string; leaderId: string }
  | { type: 'unassign'; creatureId: string }
  | { type: 'swapCreature'; outId: string; inId: string }
  | { type: 'trainStat'; creatureId: string; stat: keyof Stats }
  | { type: 'upgradeGym'; gymId: string }
  | { type: 'fortifyGym'; gymId: string }
  | { type: 'upgradeLeader'; leaderId: string }
  | { type: 'trainLeaderStat'; leaderId: string; stat: LeaderStatKey }
  | { type: 'trainCreature'; creatureId: string }
  | { type: 'changeGymType'; gymId: string; newType: CreatureType }
  | { type: 'expandGymTeam'; gymId: string }
  | { type: 'learnMove'; creatureId: string; moveType: CreatureType }
  | { type: 'forgetMove'; creatureId: string; moveType: CreatureType }
  | { type: 'setProfile'; name: string; leagueName: string; avatar: AvatarConfig }
  | { type: 'placeGuard'; creatureId: string; segment: number }
  | { type: 'removeGuard'; creatureId: string }
  | { type: 'swapGuard'; outId: string; inId: string }
  | { type: 'tick'; count: number }
  | { type: 'buyCreature'; catalogId: string }
  | { type: 'buyAndAssign'; catalogId: string; leaderId: string }
  | { type: 'unlockSpeed'; speed: 3 | 8 }
  | { type: 'buyAspirantSlot' }
  | { type: 'explore'; zoneId: string }
  | { type: 'throwOrb' }
  | { type: 'bait' }
  | { type: 'companion'; creatureId: string | null }
  | { type: 'leaveEncounter' }
  | { type: 'levelUp'; creatureId: string }
  | { type: 'evolve'; creatureId: string; speciesId: string }
  | { type: 'unlock'; key: string }
  | { type: 'upgradeElite'; id: string }
  | { type: 'changeEliteType'; id: string; newType: CreatureType }
  | { type: 'dismissReward' }
  | { type: 'reset' };
