import { PAL } from "@/game/palette";

/** Sprites dibujados a mano como matrices de caracteres. Cada letra es un color de PAL. */

type ColorMap = Record<string, string>;

export type Sprite = { right: HTMLCanvasElement; left: HTMLCanvasElement; w: number; h: number };

const ROBOT_COLORS: ColorMap = {
  k: PAL.void,
  l: PAL.metalLight,
  s: PAL.metal,
  d: PAL.metalDark,
  y: PAL.emberLight,
  r: PAL.ember,
  e: PAL.sparkLight,
  b: PAL.spark,
};

const ROBOT_BODY = [
  "....k.....",
  "...kyk....",
  "....k.....",
  ".kkkkkkk..",
  "kllllllsk.",
  "klkkkkksk.",
  "klkkkebsk.",
  "kllllllsk.",
  ".kssyrsk..",
  ".ksdrydk..",
];

const ROBOT_BODY_BLINK = ROBOT_BODY.map((row, i) => (i === 6 ? "klkkkkksk." : row));

const LEGS = {
  stand: [".ksssssk..", "..kd.dk...", "..kd.dk...", ".kkk.kkk.."],
  runA: [".ksssssk..", "..kd.kd...", ".kd...kd..", ".kk....kk."],
  runB: [".ksssssk..", "..kd.dk...", "..kdkdk...", "..kkkkk..."],
  runC: [".ksssssk..", "...kd.kd..", "..kd...kd.", "..kk...kk."],
  jump: [".ksssssk..", ".kdk.kdk..", "..kk.kk...", ".........."],
  fall: [".ksssssk..", "kd.....dk.", "kd.....dk.", "k.......k."],
};

function bake(rows: string[], colors: ColorMap): Sprite {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const right = document.createElement("canvas");
  right.width = w;
  right.height = h;
  const g = right.getContext("2d")!;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const c = colors[rows[y][x]];
      if (!c) continue;
      g.fillStyle = c;
      g.fillRect(x, y, 1, 1);
    }
  }
  const left = document.createElement("canvas");
  left.width = w;
  left.height = h;
  const lg = left.getContext("2d")!;
  lg.translate(w, 0);
  lg.scale(-1, 1);
  lg.drawImage(right, 0, 0);
  return { right, left, w, h };
}

export type HeroPose = "idle" | "blink" | "runA" | "runB" | "runC" | "jump" | "fall";

export type LifeKind = "grass" | "sprout" | "flower" | "mushroom" | "fern" | "mouse" | "snail" | "moth";

export type SpriteBank = {
  hero: Record<HeroPose, Sprite>;
  lampOff: Sprite;
  lampOn: Sprite;
  firefly: [Sprite, Sprite];
  life: Record<LifeKind, { asleep: Sprite | null; awake: Sprite[] }>;
};

const LAMP = [
  ".kkkkk.",
  "kgg3ggk",
  "kg333gk",
  "kgg3ggk",
  ".kkkkk.",
  "..kmk..",
  "..kmk..",
  "..kmk..",
  "..kmk..",
  "..kmk..",
  "..kmk..",
  "..kmk..",
  "..kmk..",
  "..kmk..",
  "..kmk..",
  "..kmk..",
  ".kmmmk.",
  "kmmmmmk",
];

const FIREFLY_A = [".f.", "fFf", ".f."];
const FIREFLY_B = ["...", ".F.", "..."];

const LIFE_ROWS: Record<LifeKind, { asleep: string[] | null; awake: string[][] }> = {
  grass: { asleep: ["a.a.a", ".aaa.", "aaaaa"], awake: [["l.l.l", ".lgl.", "ggggg"], [".l.l.", "lglgl", "ggggg"]] },
  sprout: { asleep: ["...", ".a.", ".a.", "aaa"], awake: [[".l.", "lgl", ".g.", "ggg"], ["l..", ".gl", ".g.", "ggg"]] },
  flower: {
    asleep: ["..a..", "..a..", ".aa..", "..a..", "..a..", ".aaa."],
    awake: [
      [".ppp.", "ppYpp", ".ppp.", "..g.l", "l.g..", ".ggg."],
      ["..p..", ".pYp.", "..p..", "..g.l", "l.g..", ".ggg."],
    ],
  },
  mushroom: { asleep: [".aa.", "aaaa", ".a..", ".a.."], awake: [[".cc.", "cCCc", ".w..", ".w.."], [".cc.", "cCcc", ".w..", ".w.."]] },
  fern: {
    asleep: ["a...a", ".a.a.", "a.a.a", ".aaa.", "..a.."],
    awake: [["l...l", ".l.l.", "l.g.l", ".lgl.", "..g.."], [".l.l.", "l.l.l", ".lgl.", ".lgl.", "..g.."]],
  },
  mouse: { asleep: null, awake: [["..aa.", "aaaaw", "k.a.a"], ["..aa.", "aaaaw", ".ka.a"]] },
  snail: { asleep: [".ss..", "sSs..", "bbbb."], awake: [[".ss..", "sSs.e", "bbbbb"], [".ss.e", "sSs..", "bbbbb"]] },
  moth: { asleep: null, awake: [["w.w", ".a."], [".w.", "waw"]] },
};

const FLOWER_TINTS = [PAL.rose, PAL.gold, PAL.sparkLight];

function lifeColors(tint: number): ColorMap {
  return {
    a: PAL.ashDark,
    l: PAL.leaf,
    g: PAL.moss,
    p: FLOWER_TINTS[tint % FLOWER_TINTS.length],
    Y: PAL.gold,
    c: PAL.spark,
    C: PAL.sparkLight,
    w: PAL.bone,
    k: PAL.ashDark,
    s: PAL.gold,
    S: PAL.goldDark,
    b: PAL.ash,
    e: PAL.ash,
  };
}

function asleepColors(): ColorMap {
  const c = lifeColors(0);
  for (const key of Object.keys(c)) c[key] = key === "a" ? PAL.stoneLight : PAL.stone;
  return c;
}

export function buildSprites(): SpriteBank {
  const hero = {} as Record<HeroPose, Sprite>;
  hero.idle = bake([...ROBOT_BODY, ...LEGS.stand], ROBOT_COLORS);
  hero.blink = bake([...ROBOT_BODY_BLINK, ...LEGS.stand], ROBOT_COLORS);
  hero.runA = bake([...ROBOT_BODY, ...LEGS.runA], ROBOT_COLORS);
  hero.runB = bake([...ROBOT_BODY, ...LEGS.runB], ROBOT_COLORS);
  hero.runC = bake([...ROBOT_BODY, ...LEGS.runC], ROBOT_COLORS);
  hero.jump = bake([...ROBOT_BODY, ...LEGS.jump], ROBOT_COLORS);
  hero.fall = bake([...ROBOT_BODY, ...LEGS.fall], ROBOT_COLORS);
  const life = {} as SpriteBank["life"];
  (Object.keys(LIFE_ROWS) as LifeKind[]).forEach((kind) => {
    const def = LIFE_ROWS[kind];
    const tints = kind === "flower" ? [0, 1, 2] : [0];
    life[kind] = {
      asleep: def.asleep ? bake(def.asleep, asleepColors()) : null,
      awake: tints.flatMap((tint) => def.awake.map((rows) => bake(rows, lifeColors(tint)))),
    };
  });
  const lampBase = { k: PAL.void, m: PAL.metalDark };
  return {
    hero,
    lampOff: bake(LAMP, { ...lampBase, g: PAL.stoneDark, "3": PAL.deep }),
    lampOn: bake(LAMP, { ...lampBase, g: PAL.gold, "3": PAL.emberHot }),
    firefly: [bake(FIREFLY_A, { f: PAL.fireflyDark, F: PAL.firefly }), bake(FIREFLY_B, { f: PAL.fireflyDark, F: PAL.firefly })],
    life,
  };
}
