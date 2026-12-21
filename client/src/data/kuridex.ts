// Kuridex: los 100 Kurimons de Joan y Kurixiva (láminas 001-100). Tipo asignado según su ilustración.
import type { CreatureType, Rarity } from '../domain/types';

export interface KurimonRow {
  no: number;
  name: string;
  type: CreatureType;
  /** Segundo tipo: la primera forma de cada familia nunca lo tiene; las evoluciones, a veces. */
  type2?: CreatureType;
  rarity: Rarity;
}

/** C = Común, P = Poco común, R = Raro, L = Legendario (tal cual en la Kuridex). */
const R: Record<string, Rarity> = { C: 'comun', P: 'rara', R: 'epica', L: 'legendaria' };

const TABLE = `
001 Semillín planta C|002 Brotario planta P|003 Selvario planta R
004 Brasalín fuego C|005 Fogarín fuego P|006 Volcanor fuego R
007 Gotín agua C|008 Pulpario agua P|009 Abisalor agua R
010 Orugín bicho C|011 Capullín bicho P|012 Mariposia bicho C
013 Larvín bicho C|014 Crisalín bicho P|015 Avispor bicho C
016 Picholín volador C|017 Alarín volador P|018 Halconor volador C
019 Ratolín normal C|020 Colmillor normal P
021 Picorín volador C|022 Picofiero volador P
023 Serpentín veneno C|024 Cobralia veneno P
025 Chispín electrico C|026 Voltaria electrico P
027 Arenín tierra C|028 Dunalor tierra P
029 Espinín veneno C|030 Espinaria veneno P|031 Reinalia veneno P
032 Cornín roca C|033 Cornario roca P|034 Reynalor roca R
035 Lunín hada C|036 Lunaria hada P
037 Zorralín fuego C|038 Brasaria fuego P
039 Globín normal C|040 Globaria normal P
041 Murcielín siniestro C|042 Vampiralor siniestro P
043 Raicín planta C|044 Floraria planta P|045 Petalor planta R
046 Setín bicho C|047 Setario bicho P
048 Polillín bicho C|049 Noctaria bicho P
050 Topín tierra C|051 Topalor tierra P
052 Gatín normal C|053 Felinaria normal C
054 Patín agua C|055 Psipatín agua C
056 Monín lucha C|057 Puñalor lucha C
058 Perrín fuego C|059 Canbrasor fuego C
060 Renacuín agua C|061 Renalor agua P|062 Puñagua agua R
063 Mentin psiquico C|064 Mentario psiquico P|065 Cerebralor psiquico R
066 Musculín lucha C|067 Musculario lucha P|068 Bravalor lucha R
069 Tallín planta C|070 Campanaria planta P|071 Devoralor planta R
072 Medusín agua C|073 Tentacularia agua C
074 Rocín roca C|075 Rocario roca P|076 Montañor roca R
077 Potrín fuego C|078 Galoparia fuego C
079 Lentín agua C|080 Sabialor agua R
081 Imantín acero C|082 Imantalor acero R
083 Cebolín normal P
084 Avestrín normal C|085 Correraria volador C
086 Foquín hielo C|087 Glacialia hielo P
088 Lodín veneno C|089 Lodalor veneno C
090 Conchín agua C|091 Perlalor hielo R
092 Gasín fantasma C|093 Sombralín fantasma P|094 Fantasmalor fantasma R
095 Serpieroca roca R
096 Glaciaris hielo L
097 Tormentis electrico L
098 Fénixor fuego L
099 Celestior dragon L
100 Primordior dragon L
`;

const SECOND: Record<number, CreatureType> = {
  5: 'roca', 6: 'dragon', 8: 'hada', 9: 'hielo', 12: 'hada', 15: 'veneno', 17: 'normal', 22: 'lucha', 24: 'psiquico',
  28: 'roca', 30: 'roca', 31: 'roca', 34: 'lucha', 36: 'psiquico', 38: 'siniestro', 40: 'hada', 42: 'volador',
  44: 'hada', 45: 'veneno', 47: 'planta', 49: 'siniestro', 51: 'roca', 53: 'hada', 55: 'psiquico', 57: 'roca',
  62: 'lucha', 68: 'roca', 70: 'veneno', 71: 'veneno', 73: 'veneno', 76: 'planta', 78: 'hada', 80: 'tierra',
  82: 'electrico', 83: 'planta', 85: 'dragon', 87: 'agua', 89: 'roca', 91: 'hielo', 93: 'veneno', 94: 'siniestro',
  95: 'dragon', 96: 'volador', 97: 'volador', 98: 'volador', 99: 'psiquico', 100: 'hada',
};

export const KURIDEX: KurimonRow[] = TABLE.split(/[|\n]/)
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => {
    const [no, name, type, r] = s.split(' ');
    return { no: Number(no), name, type: type as CreatureType, type2: SECOND[Number(no)], rarity: R[r] };
  });

/** Familias evolutivas, tal como salen en las láminas (cada lista va de la forma básica a la final). */
export const CHAINS: number[][] = [
  [1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13, 14, 15], [16, 17, 18], [19, 20], [21, 22], [23, 24], [25, 26],
  [27, 28], [29, 30, 31], [32, 33, 34], [35, 36], [37, 38], [39, 40], [41, 42], [43, 44, 45], [46, 47], [48, 49],
  [50, 51], [52, 53], [54, 55], [56, 57], [58, 59], [60, 61, 62], [63, 64, 65], [66, 67, 68], [69, 70, 71], [72, 73],
  [74, 75, 76], [77, 78], [79, 80], [81, 82], [83], [84, 85], [86, 87], [88, 89], [90, 91], [92, 93, 94], [95], [96],
  [97], [98], [99], [100],
];

/** Ruta pública de la ilustración de un Kurimon. */
export const kuriImage = (no: number): string => `${import.meta.env.BASE_URL}kurimons/${String(no).padStart(3, '0')}.jpg`;
