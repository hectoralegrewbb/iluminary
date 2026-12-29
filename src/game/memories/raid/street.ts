import { baked, fade, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { remainArt } from "@/game/decor/remainsArt";
import type { Light } from "@/game/lighting";
import { STAGE_H, STAGE_W, drawPerson } from "@/game/memories/kit";
import type { Solid } from "@/game/memories/flight/body";
import { BRICK, drawTower, styleAt, type Tower } from "@/game/memories/town/facade";
import { drawPavement } from "@/game/memories/town/props";
import { drawShops } from "@/game/memories/town/shops";
import { drawRow, drawVeil } from "@/game/memories/town/flyingCity";
import { PEOPLE } from "@/game/memories/town/people";
import { drawArk, drawFire, drawRubble } from "@/game/memories/war/fleet";
import { drawShot, drawTrooper } from "@/game/memories/war/hunters";
import { NEON, PAL } from "@/game/palette";

/** La misma avenida, el día que empezó la guerra. Se recorre al revés, hacia casa. */

export const MAP_W = 3000;
export const MAP_H = 720;
export const GROUND = 134;
export const HOME = { x: 34, y: 66 };
/** El cráter que queda en la puerta de casa. */
export const HOLE = { x: 134, w: 74, floor: 690 };

const TOWERS: Tower[] = [{ x: 0, w: 124, top: 20, paint: BRICK, made: "brick", seed: 13, dim: 2 }];
for (let x = 214, i = 1; x < MAP_W; i++) {
  const w = 90 + Math.floor(rand(i * 4) * 60);
  TOWERS.push({ x, w, top: 14 + Math.floor(rand(i * 6) * 62), ...styleAt(i, 2), seed: 60 + i, dim: 0.97, ruin: true, roof: true });
  x += w + (i % 2 ? 6 : 40);
}
export const solids = (broken: boolean): Solid[] => (broken
  ? [{ x: -60, y: GROUND, w: HOLE.x + 60, h: MAP_H }, { x: HOLE.x + HOLE.w, y: GROUND, w: MAP_W, h: MAP_H }, { x: 0, y: HOLE.floor, w: 400, h: 60 }]
  : [{ x: -60, y: GROUND, w: MAP_W + 120, h: 60 }]);

const FIRES = TOWERS.slice(1).flatMap((t, i) => (rand(i * 7) > 0.35 ? [{ x: t.x + 20 + rand(i) * (t.w - 40), y: t.top + 30 + rand(i * 2) * 60, s: 9 + rand(i * 5) * 9 }] : []));
const RUBBLE = Array.from({ length: 24 }, (_, i) => ({ x: 260 + i * 114 + rand(i) * 40, w: 26 + rand(i * 3) * 34 }));

const still = () => baked("cien-calle", MAP_W, 152, (g) => {
  TOWERS.forEach((t) => drawTower(g, t, { ground: GROUND, h: 152 }));
  drawShops(g, TOWERS, GROUND, 2);
  g.globalCompositeOperation = "source-atop";
  fade(g, MAP_W, 152, 0.1);
  g.globalCompositeOperation = "source-over";
  RUBBLE.forEach((r, i) => drawRubble(g, r.x, GROUND, r.w, i));
  [520, 1180, 1890, 2480].forEach((x, i) => { const s = remainArt(i % 2 ? "sitting" : "walker"); g.drawImage(s.right, x, GROUND - s.h + 2); });
  drawPavement(g, MAP_W, GROUND, []);
});

/** Quién pelea y quién corre. Los de abajo van a la izquierda; los robots, a la derecha. */
const FIGHT = Array.from({ length: 30 }, (_, i) => ({ x: 330 + i * 88 + rand(i) * 30, robot: i % 2 === 0, look: i % 8 }));
const FLEE = Array.from({ length: 16 }, (_, i) => ({ x: 400 + i * 170, v: 34 + rand(i) * 20, look: (i * 5) % 8 }));
const looks: ReturnType<typeof PEOPLE.anyone>[] = [];
const lookOf = (i: number) => (looks[i] ??= PEOPLE.anyone(i));

export function drawCrowd(g: G, from: number, t: number) {
  const seen = (x: number) => x > from - 30 && x < from + STAGE_W + 30;
  for (const f of FIGHT) {
    if (!seen(f.x)) continue;
    if (f.robot) {
      const x = f.x + Math.sin(t * 0.5 + f.x) * 10;
      drawTrooper(g, x, GROUND, t, 1);
      if ((t * 1.3 + f.x) % 1 < 0.08) dot(g, x + 8, GROUND - 6, PAL.rose, 5, 2);
    } else {
      drawPerson(g, lookOf(f.look), f.x, GROUND, -1, t);
      drawShot(g, f.x - 3, GROUND - 9, t, -1);
    }
  }
  for (const f of FLEE) {
    const x = 220 + ((f.x + f.v * t) % (MAP_W - 260));
    if (seen(x)) drawPerson(g, lookOf(f.look), x, GROUND, 1, t * 1.6 + f.x, true);
  }
}
export function drawFires(g: G, from: number, t: number) {
  for (const f of FIRES) if (f.x > from - 20 && f.x < from + STAGE_W + 20) drawFire(g, f.x, f.y, Math.round(f.s), t);
  for (let i = 0; i < RUBBLE.length; i += 3) if (RUBBLE[i].x > from - 40 && RUBBLE[i].x < from + STAGE_W + 20) drawFire(g, RUBBLE[i].x + 14, GROUND - 4, 10, t + i);
}
export const fireLights = (from: number, t: number): Light[] => FIRES.filter((f) => f.x > from - 60 && f.x < from + STAGE_W + 60).map((f) => ({ x: f.x, y: f.y - 5, r: 44 + Math.sin(t * 9 + f.x) * 4, a: 0.75, tint: "ember" }));

export function drawWarSky(g: G, camX: number, t: number) {
  dot(g, 0, 0, PAL.void, STAGE_W, STAGE_H);
  dot(g, 0, 40, PAL.roomDeep, STAGE_W, 40);
  dot(g, 0, 78, PAL.emberDeep, STAGE_W, 80);
  for (let j = 0; j < 9; j++) for (let x = (j * 3) % 4; x < STAGE_W; x += j < 4 ? 2 : 4) { dot(g, x, 78 - j, PAL.emberDeep); dot(g, x, 40 - j, PAL.roomDeep); }
  for (let i = 0; i < 6; i++) {
    const x = (((i * 170 - camX * 0.06) % 780) + 780) % 780 - 160;
    drawArk(g, x, 24 + (i % 3) * 13, 220 + (i % 3) * 50, i % 4);
    // de la panza salen los disparos a la ciudad
    const k = (t * 0.55 + rand(i)) % 1;
    if (k < 0.16) { dot(g, x + 20 * (i % 3) - 20, 50, NEON.rose[1], 3, 110); dot(g, x + 20 * (i % 3) - 19, 50, PAL.bone, 1, 110); }
    if (k > 0.1 && k < 0.3) { g.globalAlpha = 0.5; dot(g, x + 20 * (i % 3) - 34, 112, PAL.emberLight, 32, 30); g.globalAlpha = 1; }
  }
  drawRow(g, 1, camX * 0.16, 18);
  drawVeil(g, 44, PAL.emberDark, 0.8);
  drawRow(g, 2, camX * 0.4, 40);
  drawVeil(g, 74, PAL.emberDeep, 0.9);
  fade(g, STAGE_W, STAGE_H, 0.12);
}

export const drawStreet = (g: G) => g.drawImage(still(), 0, 0);

/** La ventana de casa, la única prendida de la cuadra. */
export function drawWindow(g: G, on: boolean) {
  const { x, y } = HOME;
  dot(g, x - 3, y - 3, PAL.void, 32, 28);
  dot(g, x - 1, y - 1, PAL.creamDark, 28, 24);
  dot(g, x, y, on ? PAL.gold : PAL.night, 26, 22);
  if (on) dot(g, x, y, PAL.emberHot, 26, 6);
  for (const c of [0, 23]) dot(g, x + c, y, on ? PAL.paint : PAL.paintDark, 3, 22);
  dot(g, x + 13, y, PAL.void, 1, 22);
  dot(g, x - 4, y + 25, PAL.creamDark, 34, 2);
}

/** El pozo, capa por capa, hasta donde se queda. */
export function drawHole(g: G, camY: number) {
  const left = 40;
  const from = Math.max(GROUND, camY - 4);
  for (let y = from; y < Math.min(MAP_H, camY + STAGE_H + 4); y++) {
    const k = y - GROUND;
    const wall = k < 40 ? [PAL.road, PAL.roadDark] : k < 200 ? [PAL.brick, PAL.roomDark] : k < 380 ? [PAL.sew, PAL.sewDark] : [PAL.stone, PAL.stoneDark];
    const a = HOLE.x + Math.round(Math.sin(y * 0.09) * 5 + rand(Math.floor(y / 5)) * 6);
    const b = HOLE.x + HOLE.w - Math.round(Math.sin(y * 0.07 + 2) * 5 + rand(Math.floor(y / 4) + 9) * 6);
    if (k > 20) { dot(g, left - 60, y, wall[1], a - left + 60, 1); dot(g, b, y, wall[1], 300, 1); }
    dot(g, a, y, PAL.void, b - a, 1);
    dot(g, a - 3, y, wall[0], 3, 1);
    dot(g, b, y, wall[0], 3, 1);
  }
  dot(g, HOLE.x - 4, HOLE.floor, PAL.stoneDark, HOLE.w + 8, 40);
  drawRubble(g, HOLE.x + 4, HOLE.floor + 2, HOLE.w - 8, 5);
}
