import { bar, box, disc, forge, gear, moss, type Metal } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";

/** Lo que dejó la guerra: robots caídos y máquinas que nadie volvió a prender. */

const STEEL: Metal = [PAL.metal, PAL.metalDark, PAL.stoneDark];
const DARK: Metal = [PAL.stoneLight, PAL.stone, PAL.stoneDark];
const RUST: Metal = [PAL.rustLight, PAL.rust, PAL.brick];
const WORK: Metal = [PAL.copper, PAL.goldDark, PAL.emberDeep];
const RED: Metal = [PAL.brickLight, PAL.brick, PAL.emberDeep];
const HOLE: Metal = [PAL.night, PAL.night, PAL.void];

const COLORS = { k: PAL.void, M: PAL.metal, m: PAL.metalDark, d: PAL.stoneDark, v: PAL.night, r: PAL.rust, R: PAL.rustLight, g: PAL.moss, G: PAL.leaf, p: PAL.rose, y: PAL.gold, a: PAL.ashDark };

/** Se quedó sentado contra algo. Es del mismo molde que b10s. */
const SITTING = [
  ".....k..........",
  "....kak.........",
  "...kkkkkkkkk....",
  "..kMMMMMMMMmk...",
  "..kMvvvvvvvmk...",
  "..kMvvvvvvvmk...",
  "..kMvvvvvvvrk...",
  "..kMMMmmmmrrk...",
  "...kkkkkkkkk....",
  "...kkMmmmmmkk...",
  "..kMkMmddmmkmk..",
  ".kMmkMmdrmmkmk..",
  ".kmkkMmmmmrkkmk.",
  ".kmk.kkkkkkk.kk.",
  ".kkkMmkkkMmkkmk.",
  "..kMmmmkMmmmkkk.",
  "..kkkkkkkkkkkk..",
];

const HELMET = [
  "......G.p..",
  ".....G.pyp.",
  ".....G..p..",
  "....kGkkG..",
  "..kkgGmGkk.",
  ".kMMmgmmmmk",
  ".kMmmmmrmdk",
  "kkmmmmmmddk",
  ".kkkkkkkkkk",
];

/** Una cabeza enorme, enterrada hasta los ojos. */
const buried = () => forge(40, 20, (g) => {
  box(g, 3, 3, 34, 19, STEEL, 0.1);
  box(g, 9, 0, 22, 6, STEEL, 0.1);
  dot(g, 10, 4, PAL.metalDark, 20, 2);
  box(g, 7, 9, 26, 7, HOLE, 0);
  // el visor partido
  for (let i = 0; i < 9; i++) dot(g, 14 + i + Math.round(rand(i) * 1.5), 9 + Math.round(i * 0.7), PAL.metal);
  box(g, 0, 8, 5, 9, RUST, 0.1);
  box(g, 35, 10, 5, 8, RUST, 0.1);
  moss(g, 10, 1, 13);
  moss(g, 26, 4, 9);
});

/** Una mano que quedó asomando. */
const hand = () => forge(26, 28, (g) => {
  bar(g, 9, 27, 10, 18, 7, STEEL);
  box(g, 5, 13, 16, 9, STEEL, 0.08);
  for (const [x, y, h] of [[5, 4, 11], [9, 1, 13], [13, 2, 12], [17, 8, 7]]) {
    box(g, x, y, 5, h, STEEL, 0.08);
    dot(g, x + 1, y + Math.floor(h / 2), PAL.void, 3, 1);
  }
  bar(g, 4, 17, 0, 12, 3, STEEL);
  dot(g, 8, 17, PAL.rust, 5, 2);
  moss(g, 6, 13, 9);
});

/** Máquina de guerra de dos patas, vencida sobre sí misma. */
const walker = () => forge(66, 44, (g) => {
  bar(g, 42, 24, 56, 20, 4, DARK);
  bar(g, 56, 20, 53, 39, 4, DARK);
  box(g, 47, 39, 15, 5, DARK);
  box(g, 14, 13, 34, 17, STEEL, 0.08);
  box(g, 20, 7, 21, 8, STEEL, 0.08);
  box(g, 25, 3, 8, 6, RUST);
  // el ojo, apagado para siempre
  disc(g, 38, 21, 6, DARK);
  disc(g, 38, 21, 3, HOLE);
  dot(g, 36, 19, PAL.stoneLight);
  // agujeros de la pelea
  for (const [x, y] of [[18, 18], [23, 24], [29, 17]]) box(g, x, y, 4 + (x % 3), 3, HOLE, 0);
  for (let i = 0; i < 6; i++) dot(g, 17 + i * 5, 28, PAL.void);
  bar(g, 46, 17, 60, 30, 3, STEEL);
  box(g, 58, 29, 7, 6, STEEL);
  bar(g, 18, 27, 5, 30, 5, STEEL);
  disc(g, 6, 31, 4, RUST);
  bar(g, 5, 32, 10, 39, 4, STEEL);
  box(g, 3, 39, 16, 5, STEEL);
  moss(g, 16, 13, 12);
  moss(g, 22, 7, 8);
});

const digger = () => forge(62, 32, (g) => {
  bar(g, 33, 15, 45, 3, 4, WORK);
  bar(g, 45, 3, 55, 17, 3, WORK);
  disc(g, 46, 5, 2, STEEL);
  box(g, 49, 17, 12, 9, RUST, 0.15);
  for (let i = 0; i < 4; i++) dot(g, 49 + i * 3, 26, PAL.metalDark, 2, 3);
  box(g, 20, 12, 18, 11, WORK, 0.14);
  for (let i = 0; i < 4; i++) dot(g, 24 + i * 3, 15, PAL.void, 1, 5);
  box(g, 7, 4, 16, 19, WORK, 0.12);
  box(g, 10, 7, 10, 8, HOLE, 0);
  // vidrio roto
  dot(g, 11, 8, PAL.stoneLight, 1, 5);
  dot(g, 12, 12, PAL.stoneLight, 3, 1);
  box(g, 2, 22, 38, 10, DARK, 0.04);
  for (let i = 0; i < 4; i++) disc(g, 8 + i * 9, 27, 3, STEEL);
  for (let i = 0; i < 12; i++) dot(g, 4 + i * 3, 22, PAL.void);
  moss(g, 24, 12, 11);
});

const generator = () => forge(36, 22, (g) => {
  box(g, 6, 0, 4, 9, RUST);
  box(g, 1, 7, 24, 14, RED, 0.12);
  for (let i = 0; i < 5; i++) dot(g, 4 + i * 2, 11, PAL.void, 1, 6);
  disc(g, 19, 12, 2, [PAL.bone, PAL.ash, PAL.ashDark]);
  dot(g, 19, 11, PAL.rose);
  dot(g, 16, 17, PAL.void, 6, 1);
  gear(g, 28, 14, 5, STEEL);
  box(g, 0, 20, 27, 2, DARK, 0);
});

const gears = () => forge(32, 20, (g) => {
  gear(g, 22, 8, 5, RUST);
  gear(g, 10, 12, 6, STEEL);
  gear(g, 25, 16, 3, STEEL);
  dot(g, 0, 19, PAL.void, 32, 1);
});

const vending = () => forge(20, 30, (g) => {
  box(g, 1, 1, 18, 28, RED, 0.08);
  box(g, 3, 4, 10, 17, HOLE, 0);
  for (let j = 0; j < 4; j++) {
    dot(g, 4, 8 + j * 4, PAL.stone, 8, 1);
    for (let i = 0; i < 3; i++) if (rand(i * 3 + j * 7) > 0.45) dot(g, 4 + i * 3, 6 + j * 4, [PAL.spark, PAL.gold, PAL.leaf][(i + j) % 3], 2, 2);
  }
  // el vidrio, rajado
  for (let i = 0; i < 9; i++) dot(g, 11 - i, 5 + i, i % 3 ? PAL.stoneLight : PAL.ash);
  box(g, 14, 6, 4, 6, STEEL, 0);
  dot(g, 15, 14, PAL.void, 2, 1);
  box(g, 4, 22, 11, 5, HOLE, 0);
  dot(g, 2, 29, PAL.void, 3, 1);
  dot(g, 15, 29, PAL.void, 3, 1);
});

const screens = () => forge(30, 28, (g) => {
  const tv = (x: number, y: number, w: number, h: number, m: Metal) => {
    box(g, x, y, w, h, m, 0.05);
    box(g, x + 2, y + 2, w - 6, h - 4, HOLE, 0);
    dot(g, x + w - 3, y + 3, PAL.rose);
    dot(g, x + 3, y + 3, PAL.stoneLight, 2, 1);
  };
  tv(6, 0, 15, 10, DARK);
  tv(0, 10, 16, 18, STEEL);
  tv(14, 14, 16, 14, DARK);
});

export const REMAIN_ART = {
  sitting: () => bake(SITTING, COLORS),
  helmet: () => bake(HELMET, COLORS),
  buried, hand, walker, digger, generator, gears, vending, screens,
} satisfies Record<string, () => Sprite>;

export type RemainArt = keyof typeof REMAIN_ART;
const cache: Partial<Record<RemainArt, Sprite>> = {};

/** Se hornean la primera vez que un nivel los usa. */
export const remainArt = (id: RemainArt): Sprite => (cache[id] ??= REMAIN_ART[id]());
