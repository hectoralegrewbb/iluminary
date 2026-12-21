/**
 * Niveles en unidades de tile (8 px). Cada rect es { x, y, w, h } en tiles.
 * Pinchos: fila de púas que miran hacia arriba. Zarzas: bloque que mata por todos lados.
 * Las posiciones de checkpoint, meta y spawn son "pies": columna y fila del piso que pisan.
 */

export const TILE = 8;

export const T_EMPTY = 0;
export const T_SOLID = 1;
export const T_ONEWAY = 2;
export const T_SPIKE = 3;
export const T_THORN = 4;

export type TRect = { x: number; y: number; w: number; h: number };
export type Feet = { x: number; y: number };

export type MoverDef = TRect & { axis: "x" | "y"; amp: number; period: number; phase?: number };

export type LevelDef = {
  id: number;
  name: string;
  hint: string;
  /** Acento del fondo: cambia el color de las ruinas lejanas. */
  mood: "ember" | "spark" | "moss" | "rose";
  w: number;
  h: number;
  spawn: Feet;
  solids: TRect[];
  oneways: TRect[];
  spikes: TRect[];
  thorns: TRect[];
  /** Plataformas de luz: solo son sólidas mientras una luz las toca. */
  lightPlats?: TRect[];
  /** Último nivel: la luz del sol se filtra desde arriba. */
  dawn?: boolean;
  checkpoints: Feet[];
  movers: MoverDef[];
  goal: Feet;
  /** Luciérnagas: centro en tiles. */
  sparks: Feet[];
};

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: "Primer destello",
    hint: "Caminá y saltá. Tu luz despierta lo que dormía. Si te quedás quieto, se apaga.",
    mood: "ember",
    w: 88,
    h: 27,
    spawn: { x: 5, y: 20 },
    solids: [
      { x: 0, y: 20, w: 22, h: 7 },
      { x: 28, y: 20, w: 14, h: 7 },
      { x: 34, y: 15, w: 4, h: 1 },
      { x: 48, y: 17, w: 11, h: 10 },
      { x: 65, y: 20, w: 23, h: 7 },
      { x: 0, y: 0, w: 1, h: 20 },
    ],
    oneways: [],
    spikes: [],
    thorns: [],
    checkpoints: [{ x: 53, y: 17 }],
    movers: [],
    goal: { x: 82, y: 20 },
    sparks: [
      { x: 25, y: 15 },
      { x: 36, y: 12 },
      { x: 62, y: 14 },
    ],
  },
  {
    id: 2,
    name: "Segundo aliento",
    hint: "Hay huecos que un salto no cruza. Volvé a saltar en el aire.",
    mood: "spark",
    w: 114,
    h: 32,
    spawn: { x: 4, y: 23 },
    solids: [
      { x: 0, y: 23, w: 17, h: 9 },
      { x: 28, y: 23, w: 13, h: 9 },
      { x: 49, y: 16, w: 10, h: 16 },
      { x: 67, y: 23, w: 12, h: 9 },
      { x: 87, y: 19, w: 27, h: 13 },
      { x: 0, y: 0, w: 1, h: 23 },
    ],
    oneways: [{ x: 70, y: 17, w: 6, h: 1 }],
    spikes: [],
    thorns: [],
    checkpoints: [{ x: 34, y: 23 }, { x: 72, y: 23 }],
    movers: [],
    goal: { x: 106, y: 19 },
    sparks: [
      { x: 22, y: 16 },
      { x: 54, y: 10 },
      { x: 73, y: 13 },
    ],
  },
  {
    id: 3,
    name: "Muro vivo",
    hint: "Bajá por el pozo. Pegate al muro para frenar y saltá desde ahí para cruzar.",
    mood: "moss",
    w: 15,
    h: 84,
    spawn: { x: 4, y: 6 },
    solids: [
      { x: 0, y: 0, w: 2, h: 84 },
      { x: 13, y: 0, w: 2, h: 84 },
      { x: 2, y: 6, w: 5, h: 1 },
      { x: 8, y: 18, w: 5, h: 1 },
      { x: 2, y: 31, w: 6, h: 1 },
      { x: 7, y: 44, w: 6, h: 1 },
      { x: 2, y: 57, w: 6, h: 1 },
      { x: 2, y: 70, w: 11, h: 14 },
    ],
    oneways: [],
    spikes: [],
    thorns: [
      { x: 2, y: 11, w: 4, h: 1 },
      { x: 9, y: 24, w: 4, h: 1 },
      { x: 2, y: 37, w: 4, h: 1 },
      { x: 9, y: 50, w: 4, h: 1 },
      { x: 2, y: 63, w: 4, h: 1 },
    ],
    checkpoints: [{ x: 5, y: 31 }, { x: 4, y: 57 }],
    movers: [],
    goal: { x: 9, y: 70 },
    sparks: [
      { x: 11, y: 14 },
      { x: 3, y: 46 },
      { x: 11, y: 66 },
    ],
  },
  {
    id: 4,
    name: "Deriva",
    hint: "Las chapas flotan en la oscuridad. Subite y seguí caminando.",
    mood: "spark",
    w: 102,
    h: 30,
    spawn: { x: 4, y: 21 },
    solids: [
      { x: 0, y: 21, w: 15, h: 9 },
      { x: 49, y: 21, w: 12, h: 9 },
      { x: 85, y: 18, w: 17, h: 12 },
      { x: 0, y: 0, w: 1, h: 21 },
    ],
    oneways: [],
    spikes: [],
    thorns: [],
    checkpoints: [{ x: 54, y: 21 }],
    movers: [
      { x: 20, y: 20, w: 6, h: 1, axis: "x", amp: 4, period: 3.1 },
      { x: 36, y: 16, w: 6, h: 1, axis: "y", amp: 4, period: 2.6 },
      { x: 67, y: 19, w: 7, h: 1, axis: "x", amp: 5, period: 3.5, phase: 1.1 },
    ],
    goal: { x: 95, y: 18 },
    sparks: [
      { x: 30, y: 13 },
      { x: 39, y: 8 },
      { x: 79, y: 12 },
    ],
  },
  {
    id: 5,
    name: "Cables pelados",
    hint: "Los cables chispean: no los toques. Abajo y salto te deja caer de las vigas.",
    mood: "rose",
    w: 118,
    h: 32,
    spawn: { x: 4, y: 24 },
    solids: [
      { x: 0, y: 24, w: 26, h: 8 },
      { x: 26, y: 30, w: 12, h: 2 },
      { x: 38, y: 24, w: 20, h: 8 },
      { x: 58, y: 30, w: 8, h: 2 },
      { x: 66, y: 24, w: 52, h: 8 },
      { x: 93, y: 17, w: 7, h: 1 },
      { x: 100, y: 17, w: 1, h: 7 },
      { x: 0, y: 0, w: 1, h: 24 },
    ],
    oneways: [
      { x: 54, y: 17, w: 8, h: 1 },
      { x: 84, y: 19, w: 5, h: 1 },
    ],
    spikes: [
      { x: 12, y: 23, w: 4, h: 1 },
      { x: 20, y: 23, w: 4, h: 1 },
      { x: 26, y: 29, w: 12, h: 1 },
      { x: 45, y: 23, w: 5, h: 1 },
      { x: 58, y: 29, w: 8, h: 1 },
      { x: 75, y: 23, w: 5, h: 1 },
      { x: 86, y: 23, w: 5, h: 1 },
    ],
    thorns: [],
    checkpoints: [{ x: 42, y: 24 }, { x: 70, y: 24 }],
    movers: [{ x: 27, y: 22, w: 6, h: 1, axis: "x", amp: 3, period: 2.9 }],
    goal: { x: 108, y: 24 },
    sparks: [
      { x: 18, y: 19 },
      { x: 57, y: 14 },
      { x: 96, y: 14 },
    ],
  },
  {
    id: 6,
    name: "Estallido",
    hint: "En el aire, X o el botón LUZ te impulsa y enciende todo. Se recarga al pisar.",
    mood: "ember",
    w: 110,
    h: 30,
    spawn: { x: 5, y: 22 },
    solids: [
      { x: 0, y: 22, w: 18, h: 8 },
      { x: 32, y: 22, w: 12, h: 8 },
      { x: 52, y: 12, w: 10, h: 18 },
      { x: 70, y: 22, w: 14, h: 8 },
      { x: 84, y: 22, w: 26, h: 8 },
      { x: 0, y: 0, w: 1, h: 22 },
    ],
    oneways: [],
    spikes: [
      { x: 18, y: 29, w: 14, h: 1 },
      { x: 44, y: 29, w: 8, h: 1 },
      { x: 89, y: 21, w: 6, h: 1 },
    ],
    thorns: [{ x: 86, y: 15, w: 12, h: 1 }],
    checkpoints: [{ x: 38, y: 22 }, { x: 74, y: 22 }],
    movers: [],
    goal: { x: 104, y: 22 },
    sparks: [
      { x: 25, y: 14 },
      { x: 57, y: 6 },
      { x: 92, y: 18 },
    ],
  },
  {
    id: 7,
    name: "Cristal",
    hint: "Los cristales solo te sostienen si tus pasos los encienden. No te quedes quieto encima.",
    mood: "spark",
    w: 100,
    h: 30,
    spawn: { x: 5, y: 22 },
    solids: [
      { x: 0, y: 22, w: 12, h: 8 },
      { x: 12, y: 28, w: 36, h: 2 },
      { x: 48, y: 22, w: 10, h: 8 },
      { x: 58, y: 28, w: 32, h: 2 },
      { x: 90, y: 22, w: 10, h: 8 },
      { x: 0, y: 0, w: 1, h: 22 },
    ],
    oneways: [],
    spikes: [
      { x: 12, y: 27, w: 36, h: 1 },
      { x: 58, y: 27, w: 32, h: 1 },
    ],
    thorns: [],
    lightPlats: [
      { x: 16, y: 20, w: 4, h: 1 },
      { x: 24, y: 18, w: 4, h: 1 },
      { x: 32, y: 20, w: 4, h: 1 },
      { x: 40, y: 17, w: 4, h: 1 },
      { x: 62, y: 18, w: 4, h: 1 },
      { x: 72, y: 15, w: 4, h: 1 },
      { x: 82, y: 18, w: 4, h: 1 },
    ],
    checkpoints: [{ x: 52, y: 22 }],
    movers: [],
    goal: { x: 95, y: 22 },
    sparks: [
      { x: 28, y: 14 },
      { x: 53, y: 16 },
      { x: 77, y: 11 },
    ],
  },
  {
    id: 8,
    name: "Superficie",
    hint: "Arriba se filtra una luz que no es tuya. Subí.",
    mood: "ember",
    dawn: true,
    w: 20,
    h: 64,
    spawn: { x: 14, y: 60 },
    solids: [
      { x: 0, y: 0, w: 2, h: 64 },
      { x: 18, y: 0, w: 2, h: 64 },
      { x: 2, y: 60, w: 16, h: 4 },
      { x: 2, y: 40, w: 7, h: 1 },
      { x: 12, y: 19, w: 6, h: 1 },
      { x: 2, y: 0, w: 7, h: 3 },
      { x: 11, y: 0, w: 7, h: 3 },
    ],
    oneways: [
      { x: 11, y: 55, w: 5, h: 1 },
      { x: 4, y: 50, w: 5, h: 1 },
      { x: 11, y: 45, w: 5, h: 1 },
      { x: 14, y: 14, w: 4, h: 1 },
      { x: 8, y: 11, w: 4, h: 1 },
      { x: 6, y: 8, w: 8, h: 1 },
    ],
    spikes: [{ x: 3, y: 59, w: 4, h: 1 }],
    thorns: [],
    lightPlats: [
      { x: 10, y: 36, w: 4, h: 1 },
      { x: 5, y: 32, w: 4, h: 1 },
      { x: 11, y: 28, w: 4, h: 1 },
    ],
    checkpoints: [{ x: 5, y: 40 }, { x: 15, y: 19 }],
    movers: [{ x: 7, y: 24, w: 4, h: 1, axis: "y", amp: 2, period: 3 }],
    goal: { x: 10, y: 8 },
    sparks: [
      { x: 15, y: 51 },
      { x: 4, y: 28 },
      { x: 4, y: 14 },
    ],
  },
];

export type Grid = { w: number; h: number; cells: Uint8Array };

export function buildGrid(def: LevelDef): Grid {
  const cells = new Uint8Array(def.w * def.h);
  const paint = (list: TRect[], t: number) => {
    for (const r of list) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          if (x >= 0 && y >= 0 && x < def.w && y < def.h) cells[y * def.w + x] = t;
        }
      }
    }
  };
  paint(def.solids, T_SOLID);
  paint(def.oneways, T_ONEWAY);
  paint(def.spikes, T_SPIKE);
  paint(def.thorns, T_THORN);
  return { w: def.w, h: def.h, cells };
}

export function cellAt(grid: Grid, tx: number, ty: number): number {
  if (tx < 0 || tx >= grid.w) return T_SOLID;
  if (ty < 0 || ty >= grid.h) return T_EMPTY;
  return grid.cells[ty * grid.w + tx];
}
