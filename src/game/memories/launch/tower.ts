import { baked, type G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { Solid } from "@/game/memories/flight/body";
import { BRICK, NAVY, OCHRE, drawTower, townLights, type Tower } from "@/game/memories/town/facade";
import { drawBalcony, drawPavement, drawPlanter, drawRail, drawTank, drawUnit } from "@/game/memories/town/props";
import { drawShops } from "@/game/memories/town/shops";
import { PAL } from "@/game/palette";

/** El hueco entre dos edificios por donde suben, desde la terraza de casa hasta la más alta. */

export const MAP_W = 420;
export const MAP_H = 1000;
export const GROUND = 984;
/** Hasta dónde llega cada techo. */
export const HOME = 930;
export const MIDDLE = 430;
export const TOP = 130;

const TOWERS: Tower[] = [
  { x: 0, w: 130, top: MIDDLE, paint: OCHRE, seed: 11, made: "stucco" },
  { x: 290, w: 130, top: TOP, paint: NAVY, seed: 12, made: "deco" },
  { x: 130, w: 78, top: HOME, paint: BRICK, seed: 13, made: "brick" },
];
const LAMPS = [226, 270];
export const BALCONIES = [
  { x: 130, y: 858, w: 34 }, { x: 250, y: 806, w: 40 }, { x: 130, y: 742, w: 40 }, { x: 242, y: 692, w: 48 },
  { x: 130, y: 546, w: 34 }, { x: 258, y: 474, w: 32 }, { x: 252, y: 344, w: 38 }, { x: 258, y: 214, w: 32 },
];
const UNITS = [{ x: 278, y: 880, w: 12, h: 10 }, { x: 130, y: 488, w: 11, h: 9 }, { x: 278, y: 404, w: 12, h: 10 }];
const SIGN = { x: 146, y: 626, w: 76, h: 42 };

/** La plataforma de limpiar vidrios y la viga colgada: van y vienen solas. */
export const lift: Solid = { x: 238, y: 560, w: 48, h: 5 };
export const beam: Solid = { x: 180, y: 290, w: 42, h: 6 };
const ARM = 246;
export function moveParts(t: number) {
  lift.y = 556 + Math.sin(t * 0.45) * 36;
  beam.x = 190 + Math.sin(t * 0.7) * 34;
}

export const SOLIDS: Solid[] = [
  { x: -20, y: GROUND, w: MAP_W + 40, h: 40 },
  ...TOWERS.map((t) => ({ x: t.x, y: t.top, w: t.w, h: MAP_H - t.top })),
  ...BALCONIES.map((b) => ({ ...b, h: 4, top: true })),
  ...UNITS, SIGN, lift, beam,
];

/** Dónde se puede esconder en la terraza del medio, y qué la tapa. */
export const HIDES = [{ x: 20, tank: true }, { x: 62, plants: true }, { x: 104, sheet: true }] as const;

function drawSign(g: G) {
  for (const y of [636, 656]) dot(g, 130, y, PAL.metalDark, 16, 2);
  box(g, SIGN.x, SIGN.y, SIGN.w, SIGN.h, [PAL.metalLight, PAL.metalDark, PAL.stoneDark], 0);
  dot(g, SIGN.x + 3, SIGN.y + 3, PAL.hullDeep, SIGN.w - 6, SIGN.h - 6);
  // la propaganda de la ciudad nueva: un casco, sus torres y las estrellas
  for (let i = 0; i < 16; i++) dot(g, SIGN.x + 5 + rand(i) * 64, SIGN.y + 5 + rand(i + 5) * 18, PAL.hullEdge);
  for (let j = 0; j < 6; j++) dot(g, SIGN.x + 14 + j * 2, SIGN.y + 24 + j, j ? PAL.hull : PAL.hullEdge, 48 - j * 4, 1);
  [6, 11, 8, 14, 9, 5].forEach((h, i) => dot(g, SIGN.x + 19 + i * 7, SIGN.y + 24 - h, i % 2 ? PAL.hullLight : PAL.hullEdge, 5, h));
  for (let i = 0; i < 10; i++) dot(g, SIGN.x + 16 + i * 5, SIGN.y + 34, i % 3 ? PAL.gold : PAL.emberHot, 3, 2);
}

const still = () => baked("despegue-torres", MAP_W, MAP_H, (g) => {
  TOWERS.forEach((t) => drawTower(g, t, { ground: GROUND, h: MAP_H }));
  drawShops(g, TOWERS.slice(0, 2), GROUND);
  drawPlanter(g, 134, HOME, 22);
  drawTank(g, { x: 388, y: 102, w: 24, h: 28 });
  drawPlanter(g, 352, TOP, 30, 9);
  BALCONIES.forEach((b) => drawBalcony(g, b));
  UNITS.forEach((u) => drawUnit(g, u));
  drawSign(g);
  drawPavement(g, MAP_W, GROUND, LAMPS);
  // el brazo de donde cuelga la viga, y los rieles de la plataforma
  dot(g, 160, ARM, PAL.lineDark, 130, 3);
  dot(g, 160, ARM, PAL.line, 130, 1);
  for (let x = 164; x < 288; x += 12) dot(g, x, ARM + 1, PAL.void, 5, 1);
  for (const x of [244, 280]) dot(g, x, 478, PAL.metalDark, 1, 132);
});

export function drawTowers(g: G) {
  g.drawImage(still(), 0, 0);
  dot(g, lift.x, lift.y, PAL.void, lift.w, 6);
  dot(g, lift.x + 1, lift.y + 1, PAL.line, lift.w - 2, 2);
  for (let i = 2; i < lift.w - 4; i += 8) dot(g, lift.x + i, lift.y + 1, PAL.lineDark, 4, 3);
  dot(g, lift.x + 1, lift.y - 9, PAL.metal, lift.w - 2, 1);
  dot(g, lift.x + 34, lift.y - 5, PAL.spark, 5, 5);
  const mid = beam.x + beam.w / 2;
  dot(g, mid - 3, ARM + 3, PAL.metalLight, 6, 3);
  dot(g, mid, ARM + 6, PAL.metal, 1, beam.y - ARM - 14);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) dot(g, mid + s * i * 2, beam.y - 8 + i, PAL.metal, 2, 1);
  dot(g, beam.x, beam.y, PAL.void, beam.w, 7);
  dot(g, beam.x + 1, beam.y + 1, PAL.hullEdge, beam.w - 2, 2);
  dot(g, beam.x + 1, beam.y + 3, PAL.hull, beam.w - 2, 1);
  dot(g, beam.x + 1, beam.y + 4, PAL.hullLight, beam.w - 2, 2);
}

/** Los escondites van adelante de la nena. `shake` mueve el que acaba de revisar. */
export function drawHides(g: G, shake: number[], t: number) {
  HIDES.forEach((h, i) => {
    const s = shake[i] > 0 ? Math.round(Math.sin(t * 40) * 1.2) : 0;
    if ("tank" in h) drawTank(g, { x: h.x - 12 + s, y: MIDDLE - 32, w: 24, h: 34 });
    else if ("plants" in h) drawPlanter(g, h.x - 14 + s, MIDDLE, 28, 13);
    else {
      for (const x of [-18, 18]) dot(g, h.x + x, MIDDLE - 26, PAL.woodDark, 2, 26);
      dot(g, h.x - 18, MIDDLE - 24, PAL.creamDark, 38, 1);
      for (const [x, c] of [[-14, PAL.cream], [2, PAL.spark]] as const) for (let j = 0; j < 20; j++) {
        const w = Math.round(Math.sin(t * 1.6 + j * 0.3 + x) * j * 0.05) + s;
        dot(g, h.x + x + w, MIDDLE - 23 + j, c, 14, 1);
        dot(g, h.x + x + w + 11, MIDDLE - 23 + j, x < 0 ? PAL.creamDark : PAL.sparkDark, 3, 1);
      }
    }
  });
}
export const drawRails = (g: G) => BALCONIES.forEach((b) => drawRail(g, b));
export const TOWER_LIGHTS = townLights(TOWERS, GROUND, LAMPS);
