import { PAL } from "@/game/palette";

/** Sprites dibujados a mano como matrices de caracteres. Cada letra es un color de PAL. */

type ColorMap = Record<string, string>;

export type Sprite = { right: HTMLCanvasElement; left: HTMLCanvasElement; w: number; h: number };

const HERO_COLORS: ColorMap = {
  k: PAL.void,
  l: PAL.stoneLight,
  s: PAL.stone,
  d: PAL.stoneDark,
  e: PAL.emberHot,
  y: PAL.emberLight,
  r: PAL.ember,
};

const HERO_BODY = [
  "...kkkk...",
  "..klllsk..",
  ".kllsssk..",
  ".klskkkkk.",
  ".klkkekek.",
  ".klskkkkk.",
  "..kslllk..",
  ".kssyrsk..",
  ".kssrysk..",
  ".ksssssk..",
];

const HERO_BODY_BLINK = HERO_BODY.map((row, i) => (i === 4 ? ".klkkkkkk." : row));

const LEGS = {
  stand: [".kdsssdk..", "..kdddk...", "..kdkdk...", "..kk.kk..."],
  runA: [".kdsssdk..", "..kdddk...", ".kdk.kdk..", ".kk...kk.."],
  runB: [".kdsssdk..", "..kddddk..", "..kdkdk...", "..kk.kk..."],
  runC: [".kdsssdk..", "..kdddk...", "..kdk.kdk.", "..kk...kk."],
  jump: [".kdsssdk..", ".kdddddk..", "..kk.kk...", ".........."],
  fall: [".kdsssdk..", "kdsssssdk.", ".kdk..kdk.", ".k.....k.."],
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

export type SpriteBank = {
  hero: Record<HeroPose, Sprite>;
  crystalOff: Sprite;
  crystalOn: Sprite;
  spark: [Sprite, Sprite];
};

const CRYSTAL = [
  "...k...",
  "..k3k..",
  ".k332k.",
  ".k322k.",
  ".k322k.",
  ".k321k.",
  ".k221k.",
  "..k21k.",
  "..k2k..",
  ".kkkkk.",
  "kslllsk",
  "kdddddk",
];

const SPARK_A = ["..y..", ".yhy.", "yhhhy", ".yhy.", "..y.."];
const SPARK_B = [".....", "..y..", ".yhy.", "..y..", "....."];

export function buildSprites(): SpriteBank {
  const hero = {} as Record<HeroPose, Sprite>;
  hero.idle = bake([...HERO_BODY, ...LEGS.stand], HERO_COLORS);
  hero.blink = bake([...HERO_BODY_BLINK, ...LEGS.stand], HERO_COLORS);
  hero.runA = bake([...HERO_BODY, ...LEGS.runA], HERO_COLORS);
  hero.runB = bake([...HERO_BODY, ...LEGS.runB], HERO_COLORS);
  hero.runC = bake([...HERO_BODY, ...LEGS.runC], HERO_COLORS);
  hero.jump = bake([...HERO_BODY, ...LEGS.jump], HERO_COLORS);
  hero.fall = bake([...HERO_BODY, ...LEGS.fall], HERO_COLORS);
  const base = { k: PAL.void, s: PAL.stone, l: PAL.stoneLight, d: PAL.stoneDark };
  return {
    hero,
    crystalOff: bake(CRYSTAL, { ...base, "1": PAL.stoneDark, "2": PAL.stone, "3": PAL.sparkDark }),
    crystalOn: bake(CRYSTAL, { ...base, "1": PAL.goldDark, "2": PAL.gold, "3": PAL.emberHot }),
    spark: [
      bake(SPARK_A, { y: PAL.emberLight, h: PAL.emberHot }),
      bake(SPARK_B, { y: PAL.emberLight, h: PAL.emberHot }),
    ],
  };
}
