import type { KindOf } from "@/game/elements";
import { NEON, PAL } from "@/game/palette";
import { bake, type ColorMap, type Sprite } from "@/game/pixelArt";
import type { Theme } from "@/game/themes";

/** Sprites dibujados a mano como matrices de caracteres. Cada letra es un color de PAL. */

export type { Sprite } from "@/game/pixelArt";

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

/** Mirando arriba el ojo sube; mirando abajo la cabeza se hunde entre los hombros. */
const ROBOT_BODY_UP = ROBOT_BODY.map((row, i) => (i === 5 ? "klkkebksk." : i === 6 ? "klkkkkksk." : row));
const ROBOT_BODY_DOWN = ["..........", ...ROBOT_BODY.slice(0, 8), ROBOT_BODY[9]];

const LEGS = {
  stand: [".ksssssk..", "..kd.dk...", "..kd.dk...", ".kkk.kkk.."],
  runA: [".ksssssk..", "..kd.kd...", ".kd...kd..", ".kk....kk."],
  runB: [".ksssssk..", "..kd.dk...", "..kdkdk...", "..kkkkk..."],
  runC: [".ksssssk..", "...kd.kd..", "..kd...kd.", "..kk...kk."],
  jump: [".ksssssk..", ".kdk.kdk..", "..kk.kk...", ".........."],
  fall: [".ksssssk..", "kd.....dk.", "kd.....dk.", "k.......k."],
};

export type HeroPose = "idle" | "blink" | "up" | "down" | "runA" | "runB" | "runC" | "jump" | "fall";

/** Todo lo vivo que tiene dibujo propio. La enredadera se dibuja aparte porque cambia de largo. */
export type LifeKind = Exclude<KindOf<"plant">, "vine">;

export type SpriteBank = {
  hero: Record<HeroPose, Sprite>;
  /** Punto de control apagado y prendido, según el tema. */
  lamps: Record<Theme["lamp"], [Sprite, Sprite]>;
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

/** Batería de la ciudad: tres celdas que se llenan. */
const BATTERY = [
  "...kkkkk...",
  "...keeek...",
  ".kkkkkkkkk.",
  "keeeeeeeelk",
  "kl11111112k",
  "kl11111112k",
  "kldddddddlk",
  "kl11111112k",
  "kl11111112k",
  "kldddddddlk",
  "kl11111112k",
  "kl11111112k",
  "kllllllllkk",
  ".kkkk3kkkk.",
  "kelllllllek",
  "kkkkkkkkkkk",
];

/** Flor del bosque: pimpollo cerrado y flor abierta. */
const BUD = ["....V....", "...VvV...", "...VvV...", "...VvV...", "....g....", "....g....", "....g....", "..l.g....", "...lg.l..", "....gl...", "....g....", "....g....", "...ggg...", ".ggglggg."];
const BLOOM = ["....v....", "v...v...v", "vv.vwv.vv", ".vvwywvv.", "..vwyyv..", ".Vvvwvv.V", ".V..g..V.", "....g....", "....g....", "..l.g....", "...lg.l..", "....gl...", "....g....", "....g....", "...ggg...", ".ggglggg."];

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
  bell: {
    asleep: ["..aa..", ".a..a.", ".a....", ".a....", ".a....", ".a....", "aaa..."],
    awake: [
      ["..ggg...", ".g...g..", ".g..vvv.", ".g..vVv.", ".g...t..", "lg......", ".g.l....", "ggg....."],
      ["..ggg...", ".g...g..", ".g..vVv.", ".g..vvv.", ".g......", "lg...t..", ".g.l....", "ggg....."],
    ],
  },
  coral: {
    asleep: ["a..a..a", "a.a.a.a", ".aa.aa.", "..aaa..", "...a..."],
    awake: [
      ["t..v..t", "g.g.g.g", ".gg.gg.", "t.ggg.t", "..gg...", "...g..."],
      ["v..t..v", "g.g.g.g", ".gg.gg.", "v.ggg.v", "..gg...", "...g..."],
    ],
  },
  lure: {
    asleep: [".aa..", "a..a.", "a....", "a....", ".a...", ".a...", ".a...", "aaa.."],
    awake: [
      [".ggg..", "g...g.", "g...C.", "g..CwC", "g...C.", ".g....", ".g....", ".gl...", "lg....", ".g....", "ggg..."],
      [".ggg..", "g...g.", "g...c.", "g..cCc", "g...c.", ".g....", ".g....", ".gl...", "lg....", ".g....", "ggg..."],
    ],
  },
  jelly: {
    asleep: null,
    awake: [
      ["..vvv..", ".vVwVv.", "vVVVVVv", "v.v.v.v", ".t.t.t.", ".t...t.", "...t..."],
      [".......", ".vvvvv.", "vVVwVVv", "vvVVVvv", ".t.v.t.", "..t.t..", ".t...t."],
    ],
  },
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
    v: PAL.violet,
    V: PAL.violetDark,
    t: PAL.mossGlow,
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
  hero.up = bake([...ROBOT_BODY_UP, ...LEGS.stand], ROBOT_COLORS);
  hero.down = bake([...ROBOT_BODY_DOWN, ...LEGS.stand], ROBOT_COLORS);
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
  const batteryBase = { k: PAL.hullVoid, e: PAL.hullEdge, l: PAL.hullLight, d: PAL.hullDark };
  const bloomColors = { g: PAL.mossGlowDark, l: PAL.barkLight, v: PAL.violet, V: PAL.violetDark, w: PAL.bone, y: PAL.gold };
  return {
    hero,
    lamps: {
      lamp: [bake(LAMP, { ...lampBase, g: PAL.stoneDark, "3": PAL.deep }), bake(LAMP, { ...lampBase, g: PAL.gold, "3": PAL.emberHot })],
      battery: [bake(BATTERY, { ...batteryBase, "1": PAL.hullDeep, "2": PAL.hullDeep, "3": NEON.ember[1] }), bake(BATTERY, { ...batteryBase, "1": NEON.life[2], "2": NEON.life[1], "3": NEON.life[3] })],
      bloom: [bake(BUD, bloomColors), bake(BLOOM, bloomColors)],
    },
    firefly: [bake(FIREFLY_A, { f: PAL.fireflyDark, F: PAL.firefly }), bake(FIREFLY_B, { f: PAL.fireflyDark, F: PAL.firefly })],
    life,
  };
}
