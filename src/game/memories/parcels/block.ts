import { baked, type G } from "@/game/cutKit";
import type { Solid } from "@/game/memories/flight/body";
import { BRICK, CLAY, NAVY, TEAL, drawTower, townLights, type Tower } from "@/game/memories/town/facade";
import { drawAntenna, drawBalcony, drawPavement, drawPlanter, drawRail, drawTank, drawUnit } from "@/game/memories/town/props";
import { drawShops } from "@/game/memories/town/shops";

/** La manzana donde reparte D33: cuatro edificios con gente adentro, un pasaje angosto y una avenida. */

export const MAP_W = 880;
export const MAP_H = 420;
export const GROUND = 404;

const TOWERS: Tower[] = [
  { x: 0, w: 124, top: 310, paint: CLAY, seed: 1, made: "stucco" },
  { x: 254, w: 118, top: 196, paint: BRICK, seed: 2, made: "brick" },
  { x: 448, w: 126, top: 118, paint: NAVY, seed: 3, made: "deco" },
  { x: 722, w: 158, top: 236, paint: TEAL, seed: 4, made: "panel" },
];

const BALCONIES = [
  { x: 216, y: 318, w: 38 }, { x: 224, y: 254, w: 30 }, { x: 372, y: 350, w: 34 }, { x: 574, y: 210, w: 30 }, { x: 574, y: 300, w: 30 },
  { x: 684, y: 322, w: 38 }, { x: 698, y: 250, w: 24 },
];
/** Aparatos que sobresalen y hay que esquivar. */
const UNITS = [{ x: 124, y: 346, w: 11, h: 9 }, { x: 436, y: 300, w: 12, h: 10 }, { x: 436, y: 232, w: 12, h: 10 }, { x: 372, y: 262, w: 11, h: 9 }, { x: 574, y: 158, w: 12, h: 10 }];
const TANKS = [{ x: 338, y: 172, w: 20, h: 24 }, { x: 458, y: 90, w: 24, h: 28 }, { x: 838, y: 210, w: 22, h: 26 }];
const LAMPS = [150, 232, 594, 706];

export const SOLIDS: Solid[] = [
  { x: -20, y: GROUND, w: MAP_W + 40, h: 40 },
  ...TOWERS.map((t) => ({ x: t.x, y: t.top, w: t.w, h: MAP_H - t.top })),
  ...BALCONIES.map((b) => ({ x: b.x, y: b.y, w: b.w, h: 4, top: true })),
  ...UNITS, ...TANKS,
];

const still = () => baked("reparto-manzana", MAP_W, MAP_H, (g) => {
  TOWERS.forEach((t) => drawTower(g, t, { ground: GROUND, h: MAP_H }));
  drawShops(g, TOWERS, GROUND);
  TANKS.forEach((k) => drawTank(g, k));
  for (const [x, y, h] of [[20, 310, 22], [300, 196, 18], [560, 118, 30], [800, 236, 24]]) drawAntenna(g, x, y, h);
  for (const [x, y, w] of [[258, 196, 26], [496, 118, 28], [768, 236, 34]]) drawPlanter(g, x, y, w);
  BALCONIES.forEach((b) => drawBalcony(g, b));
  UNITS.forEach((u) => drawUnit(g, u));
  drawPavement(g, MAP_W, GROUND, LAMPS);
});

export const drawBlock = (g: G) => g.drawImage(still(), 0, 0);
export const drawRails = (g: G) => BALCONIES.forEach((b) => drawRail(g, b));
export const BLOCK_LIGHTS = townLights(TOWERS, GROUND, LAMPS);
