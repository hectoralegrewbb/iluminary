export const PLAYER_W = 18;
export const PLAYER_H = 34;

export type Rect = { x: number; y: number; w: number; h: number };

export type MoverDef = Rect & {
  axis: "x" | "y";
  amp: number;
  period: number;
  phase?: number;
};

export type LevelDef = {
  id: number;
  name: string;
  hint: string;
  w: number;
  h: number;
  /** Feet position on solid ground. */
  spawn: { x: number; y: number };
  solids: Rect[];
  oneways: Rect[];
  hazards: Rect[];
  /** Crystal base sits on a surface. y is the surface. */
  checkpoints: { x: number; y: number }[];
  movers: MoverDef[];
  /** Portal center. */
  goal: { x: number; y: number };
};

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: "Primer destello",
    hint: "Corre y salta. Cada acción enciende el mapa; si te detienes, vuelve la oscuridad.",
    w: 1760,
    h: 540,
    spawn: { x: 96, y: 400 },
    solids: [
      { x: 0, y: 400, w: 440, h: 140 },
      { x: 560, y: 400, w: 280, h: 140 },
      { x: 960, y: 328, w: 220, h: 212 },
      { x: 1300, y: 400, w: 460, h: 140 },
    ],
    oneways: [],
    hazards: [],
    checkpoints: [{ x: 1060, y: 328 }],
    movers: [],
    goal: { x: 1620, y: 364 },
  },
  {
    id: 2,
    name: "Segundo aliento",
    hint: "Hay huecos que un solo salto no cruza. Vuelve a saltar en el aire.",
    w: 2280,
    h: 640,
    spawn: { x: 80, y: 460 },
    solids: [
      { x: 0, y: 460, w: 340, h: 180 },
      { x: 560, y: 460, w: 260, h: 180 },
      { x: 980, y: 300, w: 200, h: 340 },
      { x: 1340, y: 460, w: 240, h: 180 },
      { x: 1740, y: 380, w: 540, h: 260 },
    ],
    oneways: [],
    hazards: [],
    checkpoints: [{ x: 680, y: 460 }],
    movers: [],
    goal: { x: 2060, y: 344 },
  },
  {
    id: 3,
    name: "Muro vivo",
    hint: "Pégate al muro para deslizarte. Salta mientras deslizas para cruzar al otro lado.",
    w: 300,
    h: 1680,
    spawn: { x: 96, y: 120 },
    solids: [
      { x: 0, y: 0, w: 44, h: 1680 },
      { x: 256, y: 0, w: 44, h: 1680 },
      { x: 44, y: 120, w: 96, h: 22 },
      { x: 150, y: 360, w: 106, h: 20 },
      { x: 44, y: 620, w: 110, h: 20 },
      { x: 146, y: 880, w: 110, h: 20 },
      { x: 44, y: 1140, w: 110, h: 20 },
      { x: 44, y: 1400, w: 212, h: 280 },
    ],
    oneways: [],
    hazards: [
      { x: 44, y: 210, w: 78, h: 26 },
      { x: 178, y: 470, w: 78, h: 26 },
      { x: 44, y: 740, w: 78, h: 26 },
      { x: 178, y: 1000, w: 78, h: 26 },
      { x: 44, y: 1260, w: 70, h: 26 },
    ],
    checkpoints: [{ x: 100, y: 620 }],
    movers: [],
    goal: { x: 180, y: 1364 },
  },
  {
    id: 4,
    name: "Deriva",
    hint: "Las plataformas se mueven en la oscuridad. Ilumina el salto y quédate encima.",
    w: 2040,
    h: 600,
    spawn: { x: 90, y: 420 },
    solids: [
      { x: 0, y: 420, w: 300, h: 180 },
      { x: 980, y: 420, w: 230, h: 180 },
      { x: 1700, y: 360, w: 340, h: 240 },
    ],
    oneways: [],
    hazards: [],
    checkpoints: [{ x: 1090, y: 420 }],
    movers: [
      { x: 390, y: 400, w: 128, h: 20, axis: "x", amp: 78, period: 3.1 },
      { x: 700, y: 330, w: 118, h: 20, axis: "y", amp: 72, period: 2.6 },
      { x: 1280, y: 390, w: 136, h: 20, axis: "x", amp: 110, period: 3.5, phase: 1.1 },
    ],
    goal: { x: 1900, y: 324 },
  },
  {
    id: 5,
    name: "Espinas",
    hint: "Las púas apagan la luz. Abajo y salto suelta las plataformas finas.",
    w: 2360,
    h: 640,
    spawn: { x: 80, y: 480 },
    solids: [
      { x: 0, y: 480, w: 520, h: 160 },
      { x: 760, y: 480, w: 400, h: 160 },
      { x: 1320, y: 480, w: 1040, h: 160 },
      { x: 1860, y: 330, w: 150, h: 18 },
      { x: 1992, y: 330, w: 22, h: 150 },
    ],
    oneways: [{ x: 1080, y: 340, w: 160, h: 14 }],
    hazards: [
      { x: 250, y: 456, w: 84, h: 24 },
      { x: 400, y: 456, w: 72, h: 24 },
      { x: 530, y: 568, w: 220, h: 28 },
      { x: 900, y: 456, w: 100, h: 24 },
      { x: 1180, y: 568, w: 130, h: 28 },
      { x: 1500, y: 456, w: 96, h: 24 },
      { x: 1720, y: 456, w: 110, h: 24 },
    ],
    checkpoints: [{ x: 840, y: 480 }],
    movers: [{ x: 548, y: 448, w: 128, h: 18, axis: "x", amp: 70, period: 2.9 }],
    goal: { x: 2160, y: 444 },
  },
];
