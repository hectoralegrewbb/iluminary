import type { G } from "@/game/cutKit";
import { box, type Metal } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { Balcony, Slab } from "@/game/memories/town/facade";
import { PAL } from "@/game/palette";

/** Lo que se pone en techos, paredes y veredas. */

export function drawTank(g: G, k: Slab) {
  for (const s of [2, k.w - 5]) dot(g, k.x + s, k.y + k.h - 6, PAL.metalDark, 3, 6);
  box(g, k.x, k.y, k.w, k.h - 5, [PAL.woodLight, PAL.wood, PAL.woodDark], 0);
  for (const y of [5, 12]) dot(g, k.x + 1, k.y + y, PAL.woodDark, k.w - 2, 1);
}
export function drawAntenna(g: G, x: number, y: number, h: number) {
  dot(g, x, y - h, PAL.metalDark, 1, h);
  for (const q of [0, 4, 8]) dot(g, x - 4 + q / 4, y - h + q, PAL.metal, 9 - q / 2, 1);
}
/** Un cantero; `tall` es cuánto crecen las plantas. */
export function drawPlanter(g: G, x: number, y: number, w: number, tall = 6) {
  box(g, x, y - 6, w, 6, [PAL.brickLight, PAL.brick, PAL.roomDark], 0);
  for (let i = 1; i < w - 1; i++) {
    const up = tall * 0.4 + rand(i + x) * tall * 0.6;
    dot(g, x + i, y - 6 - up, rand(i * 3 + x) > 0.8 ? PAL.gold : rand(i) > 0.5 ? PAL.barkLight : PAL.bark, 1, up + 1);
  }
}
export function drawUnit(g: G, u: Slab) {
  box(g, u.x, u.y, u.w, u.h, METAL, 0);
  dot(g, u.x + 3, u.y + 3, PAL.night, u.w - 6, u.h - 6);
}
const METAL: Metal = [PAL.metalLight, PAL.metal, PAL.metalDark];

export function drawBalcony(g: G, b: Balcony) {
  dot(g, b.x - 1, b.y - 1, PAL.void, b.w + 2, 6);
  dot(g, b.x, b.y, PAL.creamDark, b.w, 4);
  dot(g, b.x, b.y, PAL.cream, b.w, 1);
  for (let i = 0; i < 6; i++) dot(g, b.x + 5 + i, b.y + 5 + i, PAL.metalDark, 2, 1);
}

/** Los barrotes van adelante de la gente. */
export function drawRail(g: G, b: Balcony) {
  dot(g, b.x, b.y - 9, PAL.metal, b.w, 1);
  for (let i = 0; i < b.w; i += 5) dot(g, b.x + i, b.y - 8, PAL.metalDark, 1, 8);
}

/** La vereda y la calle, con sus faroles prendidos. */
export function drawPavement(g: G, w: number, ground: number, lamps: number[]) {
  dot(g, 0, ground, PAL.void, w, 16);
  dot(g, 0, ground + 1, PAL.roadEdge, w, 1);
  dot(g, 0, ground + 2, PAL.roadLight, w, 4);
  for (let i = 0; i < w; i += 12) dot(g, i, ground + 2, PAL.road, 1, 4);
  dot(g, 0, ground + 6, PAL.roadDark, w, 10);
  for (const x of lamps) {
    dot(g, x, ground - 44, PAL.metalDark, 2, 44);
    dot(g, x - 5, ground - 45, PAL.metal, 12, 2);
    dot(g, x - 4, ground - 43, PAL.emberHot, 10, 2);
  }
}
