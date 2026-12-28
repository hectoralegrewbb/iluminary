import type { Thing } from "@/game/levelDoc";
import { VAULTS } from "@/game/vaults";

/**
 * Dónde va la laptop de cada nivel (cerca de un farol, fuera del recorrido) y dónde están escondidas
 * las memorias y las cintas. `npm run validar` comprueba que se llegue a todas. En los niveles hechos en el editor
 * se ponen a mano.
 */

type At = [x: number, y: number];

const LAPTOPS: At[] = [
  [57, 16], [76, 22], [95, 34], [7, 73], [45, 27], [66, 15], [96, 31], [73, 23], [58, 20], [94, 25],
  [56, 30], [97, 30], [61, 33], [128, 21], [102, 13], [100, 14], [81, 17], [92, 15], [139, 15], [68, 58],
  [242, 25], [55, 21], [65, 25], [98, 13], [84, 10], [93, 16], [120, 36], [188, 25], [78, 22], [136, 12],
  [72, 45], [90, 24], [90, 16], [184, 45], [9, 186], [232, 21], [90, 50], [167, 42], [90, 49], [164, 37],
  [172, 23], [178, 33], [14, 57], [180, 46], [9, 57], [170, 29], [171, 34], [173, 41], [97, 53], [13, 59],
  [98, 30], [188, 51], [204, 37],
];

/** Las de los niveles que se sumaron después, por id. */
const MORE_LAPTOPS: Record<number, At> = {
  101: [141, 19], 102: [82, 23], 103: [88, 28], 104: [74, 43], 105: [86, 27], 106: [25, 87], 107: [92, 25], 108: [84, 18], 54: [598, 43],
  201: [169, 21], 202: [174, 42], 203: [106, 34], 204: [193, 23], 205: [203, 25],
  206: [163, 16], 207: [215, 18], 208: [141, 17], 209: [201, 27], 210: [213, 18], 211: [165, 21], 212: [169, 16], 213: [181, 16], 214: [24, 59],
  215: [143, 20], 216: [191, 19], 217: [161, 33], 218: [237, 20], 219: [221, 19], 220: [201, 23], 221: [169, 25], 222: [131, 22], 223: [185, 17],
  224: [161, 16], 225: [169, 23], 226: [187, 18], 227: [199, 17], 228: [153, 36], 229: [193, 22], 230: [201, 17], 231: [169, 22], 232: [183, 33],
  233: [207, 42], 234: [175, 26], 235: [197, 40], 236: [23, 29], 237: [191, 33], 238: [177, 20], 239: [191, 24], 240: [195, 36], 241: [201, 15],
  242: [211, 29], 243: [181, 25], 244: [129, 13], 245: [187, 23], 246: [149, 28], 247: [191, 20],
};

/** Las diez memorias, por id de nivel; el lugar exacto está en vaults.ts. Lo que abre cada una, en memories/. El orden no cambia: la partida lo guarda. */
const DISCS = [5, 10, 208, 221, 29, 212, 234, 244, 219, 53];
export const DISC_COUNT = DISCS.length;
/** En qué orden se muestran: el del recorrido, una por capítulo y dos en Escombros. */
const DISC_ORDER = [0, 1, 2, 5, 8, 3, 4, 6, 7, 9];
/** El número que ve el jugador, desde 1, y la vuelta. */
export const discNumber = (n: number) => DISC_ORDER.indexOf(n) + 1;
export const discAt = (number: number) => DISC_ORDER[number - 1] ?? -1;

/** Los rastros de la gente de las memorias, en el orden de TRACES (entries.ts): nivel y casilla. */
const TRACES_AT: [level: number, x: number, y: number][] = [
  [3, 115, 34], [7, 88, 31], [207, 222, 18], [221, 167, 33], [228, 160, 36], [103, 80, 28],
  [233, 214, 42], [241, 188, 15], [217, 168, 33], [49, 92, 53], [231, 176, 22],
];

/** Las cintas de música, en el orden de audio/tapes: nivel y casilla. */
const TAPES_AT: [level: number, x: number, y: number][] = [
  [6, 88, 9], [13, 51, 3], [20, 36, 53], [26, 9, 12], [33, 44, 11], [40, 154, 18],
  [42, 9, 16], [44, 279, 9], [47, 337, 9], [49, 152, 54], [51, 281, 9], [52, 178, 28],
  [102, 292, 4], [105, 209, 11], [107, 107, 8],
];

/** Lo que este nivel suma a la bitácora. Los niveles van por id. */
export function logbookThings(level: number): Thing[] {
  const at = LAPTOPS[level - 1] ?? MORE_LAPTOPS[level];
  const out: Thing[] = at ? [{ kind: "laptop", x: at[0], y: at[1] }] : [];
  const disc = DISCS.indexOf(level);
  if (disc >= 0) out.push({ kind: "disc", x: VAULTS[level].disc[0], y: VAULTS[level].disc[1], variant: disc });
  TRACES_AT.forEach(([n, x, y], i) => n === level && out.push({ kind: "keepsake", x, y, variant: i }));
  TAPES_AT.forEach(([n, x, y], i) => n === level && out.push({ kind: "tape", x, y, variant: i }));
  return out;
}
