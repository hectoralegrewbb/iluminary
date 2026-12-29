import { baked, type G } from "@/game/cutKit";
import { box, moss } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import { remainArt } from "@/game/decor/remainsArt";
import { drawHall } from "@/game/memories/factory/hall";
import type { Solid } from "@/game/memories/flight/body";
import { CLAY, OCHRE, SAGE, SLATE, drawTower, styleAt, type Tower } from "@/game/memories/town/facade";
import { drawPavement } from "@/game/memories/town/props";
import { drawWall } from "@/game/memories/town/walls";
import { drawShops } from "@/game/memories/town/shops";
import { drawFire, drawRubble } from "@/game/memories/war/fleet";
import { PAL } from "@/game/palette";

/** De la fábrica a la calle, y de la calle al pozo donde empieza el juego. */

export const MAP_W = 2560;
export const MAP_H = 940;
export const GROUND = 224;
/** Donde termina la fábrica. */
export const DOOR = 488;
export const PIT = { x: 2300, w: 130, hang: 828, floor: 905 };

type Block = Solid & { kind: "machine" | "wall" | "hang" };
export const BLOCKS: Block[] = [
  { x: 176, y: 20, w: 16, h: 74, kind: "wall" }, { x: 300, y: 172, w: 34, h: 52, kind: "machine" }, { x: DOOR - 14, y: 20, w: 14, h: 66, kind: "wall" },
  { x: 650, y: 152, w: 40, h: 72, kind: "wall" }, { x: 826, y: 0, w: 32, h: 104, kind: "hang" }, { x: 992, y: 136, w: 40, h: 88, kind: "wall" }, { x: 1166, y: 0, w: 28, h: 62, kind: "hang" },
  { x: 1160, y: 156, w: 40, h: 68, kind: "wall" }, { x: 1352, y: 160, w: 46, h: 64, kind: "wall" }, { x: 1510, y: 0, w: 32, h: 112, kind: "hang" }, { x: 1686, y: 0, w: 28, h: 66, kind: "hang" },
  { x: 1680, y: 158, w: 40, h: 66, kind: "wall" }, { x: 1868, y: 142, w: 44, h: 82, kind: "wall" }, { x: 2050, y: 0, w: 32, h: 96, kind: "hang" },
];
export const SOLIDS: Solid[] = [
  { x: -40, y: GROUND, w: PIT.x + 40, h: MAP_H }, { x: PIT.x + PIT.w, y: GROUND, w: 300, h: MAP_H }, { x: -20, y: 0, w: 30, h: GROUND }, { x: 0, y: -20, w: DOOR, h: 40 }, { x: MAP_W - 20, y: 0, w: 40, h: GROUND }, ...BLOCKS,
];
/** Los que se cruzan en el camino. */
export const PICKETS = [[566, 118], [742, 92], [912, 168], [1090, 104], [1268, 96], [1440, 112], [1606, 162], [1790, 102], [1962, 100], [2140, 130]] as const;

const TOWERS: Tower[] = [];
for (let x = DOOR + 46, i = 0; x < PIT.x - 60; i++) {
  const w = 86 + Math.floor(rand(i * 5) * 66);
  TOWERS.push({ x, w: Math.min(w, PIT.x - 20 - x), top: 92 + Math.floor(rand(i * 3) * 58), ...styleAt(i, 1), seed: 140 + i, dim: 2, ruin: true, roof: true });
  x += w + 24 + Math.floor(rand(i) * 40);
}
const FIRES = [612, 1010, 1300, 1640, 1900, 2190];

const still = () => baked("rescate-calle", MAP_W, 244, (g) => {
  TOWERS.forEach((t) => drawTower(g, t, { ground: GROUND, h: 244 }));
  drawShops(g, TOWERS, GROUND, 2);
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = 0.24;
  dot(g, 0, 0, PAL.void, MAP_W, 244);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  // adentro de la fábrica
  drawHall(g, 0, DOOR, 20, GROUND, 4);
  dot(g, 0, 0, PAL.hull, DOOR, 20);
  dot(g, 0, 18, PAL.hullLight, DOOR, 2);
  drawPavement(g, MAP_W, GROUND, []);
  dot(g, 0, GROUND, PAL.hull, DOOR, 20);
  dot(g, 0, GROUND, PAL.hullEdge, DOOR, 1);
  BLOCKS.forEach((b, i) => {
    if (b.kind === "machine") return box(g, b.x, b.y, b.w, b.h, [PAL.rustLight, PAL.rust, PAL.brick], 0.1);
    if (b.kind === "hang") {
      box(g, b.x, b.y - 4, b.w, b.h + 4, [PAL.hullEdge, PAL.hullLight, PAL.hull], 0.06);
      for (let y = b.y + 8; y < b.y + b.h - 8; y += 10) dot(g, b.x + 4, y, PAL.hullDark, b.w - 8, 3);
      for (let k = 0; k < 4; k++) dot(g, b.x + 4 + k * 7, b.y + b.h, PAL.metalDark, 1, 4 + (k * 5) % 9);
      return;
    }
    if (b.x < DOOR) return box(g, b.x, b.y, b.w, b.h, [PAL.hullEdge, PAL.hullLight, PAL.hull], 0.08);
    // lo que quedó de una casa: ladrillo o piedra, el borde comido, una ventana sin nada atrás y los hierros
    const S = [CLAY, OCHRE, SAGE, SLATE][i % 4];
    dot(g, b.x - 1, b.y - 1, PAL.void, b.w + 2, b.h + 1);
    drawWall(g, i % 2 ? "brick" : "stucco", b, { ...S, wall: S.hi, lo: S.wall }, i * 3);
    dot(g, b.x, b.y, S.trim, b.w, 1);
    for (let k = 0; k < b.w - 3; k += 4) { const up = 1 + Math.floor(rand(k + i) * 6); dot(g, b.x + k - 1, b.y - up - 1, PAL.void, 6, up + 1); dot(g, b.x + k, b.y - up, S.hi, 4, up); dot(g, b.x + k, b.y - up, S.trim, 4, 1); }
    for (const k of [6, b.w - 9]) for (let j = 0; j < 9; j++) dot(g, b.x + k + j * 0.3, b.y - 5 - j, PAL.rustLight);
    if (b.h > 50) { dot(g, b.x + b.w / 2 - 8, b.y + 14, S.trim, 16, 20); dot(g, b.x + b.w / 2 - 6, b.y + 16, PAL.void, 12, 18); dot(g, b.x + b.w / 2 - 6, b.y + 24, PAL.woodDark, 12, 2); }
  });
  for (let i = 0; i < 12; i++) drawRubble(g, DOOR + 60 + i * 150, GROUND + 1, 24 + rand(i) * 26, i + 20);
  const s = remainArt("sitting");
  for (const x of [600, 1240, 2000]) g.drawImage(s.right, x, GROUND - s.h + 1);
  g.clearRect(PIT.x, GROUND - 2, PIT.w, 30);
});
export function drawWay(g: G, t: number, from: number) {
  g.drawImage(still(), 0, 0);
  FIRES.forEach((x, i) => { if (Math.abs(x - from - 128) < 170) drawFire(g, x, GROUND, 9 + (i % 3) * 3, t + i); });
}
export const FIRE_SPOTS = FIRES;

/** El pozo hacia abajo: ladrillo, caños, tierra, y abajo de todo el musgo del nivel 1. */
export function drawPit(g: G, camY: number) {
  for (let y = Math.max(GROUND, camY - 4); y < Math.min(MAP_H, camY + 156); y++) {
    const k = y - GROUND;
    const [edge, wall] = k < 180 ? [PAL.brickLight, PAL.roomDark] : k < 420 ? [PAL.sewLight, PAL.sewDark] : [PAL.stoneLight, PAL.stoneDark];
    const a = PIT.x + Math.round(rand(Math.floor(y / 6)) * 5);
    const b = PIT.x + PIT.w - Math.round(rand(Math.floor(y / 5) + 3) * 5);
    if (k > 19) { dot(g, PIT.x - 260, y, wall, a - PIT.x + 260, 1); dot(g, b, y, wall, 300, 1); }
    dot(g, a, y, PAL.night, b - a, 1);
    if (y % 9 === 0 && rand(y) > 0.4) dot(g, a + rand(y + 1) * 90, y, PAL.stoneDark, 12, 1);
    dot(g, a - 2, y, edge, 2, 1);
    dot(g, b, y, edge, 2, 1);
  }
  if (camY + 160 < PIT.floor) return;
  dot(g, PIT.x - 200, PIT.floor, PAL.stone, 600, 50);
  dot(g, PIT.x - 200, PIT.floor, PAL.stoneEdge, 600, 1);
  for (let i = 0; i < 5; i++) moss(g, PIT.x + 6 + i * 26, PIT.floor, 18);
}
