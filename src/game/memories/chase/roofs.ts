import { baked, fade, type G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import type { Solid } from "@/game/memories/flight/body";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";
import { BRICK, PLUM, SLATE, TEAL, drawAntenna, drawTank, drawTower, type Tower } from "@/game/memories/town/facade";
import { drawStars } from "@/game/memories/town/flyingCity";
import { drawArk } from "@/game/memories/war/fleet";
import { NEON, PAL } from "@/game/palette";

/** Las terrazas, y encima la panza de una ciudad que tapa todo. Entre las dos cosas hay que pasar. */

export const MAP_W = 3760;
export const MAP_H = 240;
/** Dónde empieza el techo de chapa y dónde está el vidrio de la fábrica. */
export const LID = 640;
export const GLASS = { x: 3610, w: 90, y: 166 };

const PAINTS = [SLATE, BRICK, TEAL, PLUM];
const TOWERS: Tower[] = [];
for (let x = 0, i = 0; x < GLASS.x - 30; i++) {
  const w = i ? 150 + Math.floor(rand(i * 7) * 130) : 420;
  TOWERS.push({ x, w: Math.min(w, GLASS.x - 14 - x), top: i ? 160 + Math.floor(rand(i * 3) * 14) : 184, paint: PAINTS[i % 4], seed: 90 + i, dim: 2, ruin: false });
  x += w + 26 + Math.floor(rand(i) * 22);
}
const roofAt = (x: number) => TOWERS.find((t) => x >= t.x && x < t.x + t.w)?.top ?? 204;

/** De a uno: algo que sube, algo que baja, los dos, o algo en el medio. */
type Block = Solid & { kind: "up" | "down" | "mid" };
const BLOCKS: Block[] = [];
const KINDS = ["up", "down", "up", "gate", "down", "mid", "up", "gate", "down", "gate", "mid"] as const;
for (let x = 760, i = 0; x < GLASS.x - 130; x += 124 + Math.floor(rand(i * 5) * 34), i++) {
  const k = KINDS[i % KINDS.length];
  const w = 18 + Math.floor(rand(i * 2) * 12);
  const gap = 84 + rand(i * 9) * 56;
  const floor = roofAt(x) + 2;
  if (k === "up") BLOCKS.push({ x, y: floor - 62 - rand(i) * 18, w, h: 62 + rand(i) * 18, kind: "up" });
  if (k === "down") BLOCKS.push({ x, y: 30, w, h: 72 + rand(i) * 20, kind: "down" });
  if (k === "gate") BLOCKS.push({ x, y: 30, w, h: gap - 30 - 25, kind: "down" }, { x, y: gap + 25, w, h: floor - gap - 25, kind: "up" });
  if (k === "mid") BLOCKS.push({ x, y: 88, w: w + 16, h: 34, kind: "mid" });
}
export const SOLIDS: Solid[] = [...TOWERS.map((t) => ({ x: t.x, y: t.top, w: t.w, h: 200 })), { x: LID, y: -40, w: MAP_W, h: 78 }, ...BLOCKS, { x: GLASS.x + GLASS.w, y: 0, w: 300, h: MAP_H }];

const still = () => baked("registro-techos", MAP_W, MAP_H, (g) => {
  TOWERS.forEach((t) => drawTower(g, t, { ground: MAP_H + 40, h: MAP_H }));
  drawTank(g, { x: 60, y: 158, w: 24, h: 28 });
  drawAntenna(g, 210, 184, 34);
  drawAntenna(g, 330, 184, 22);
  // la panza
  dot(g, LID, 0, PAL.hullVoid, MAP_W, 39);
  dot(g, LID, 0, PAL.hull, MAP_W, 37);
  for (let x = LID; x < MAP_W; x += 34) {
    dot(g, x, 0, PAL.hullDark, 1, 37);
    if (rand(x) > 0.5) dot(g, x + 3, 6, PAL.hullLight, 28, 12);
    if (rand(x + 1) > 0.4) dot(g, x + 8, 24, rand(x) > 0.5 ? PAL.gold : PAL.sparkLight, 9, 3);
  }
  dot(g, LID, 33, PAL.hullLight, MAP_W, 2);
  for (let j = 0; j < 37; j++) dot(g, LID - 30 + j * 0.8, j, j < 3 ? PAL.hullEdge : PAL.hull, 32, 1);
  BLOCKS.forEach((b, i) => {
    if (b.kind === "up") {
      if (i % 3 === 0) { drawTank(g, { ...b, h: b.h + 3 }); return; }
      box(g, b.x, b.y, b.w, b.h, i % 2 ? [PAL.brickLight, PAL.brick, PAL.roomDark] : [PAL.roofLight, PAL.roof, PAL.roofDark], 0.04);
      dot(g, b.x - 2, b.y, PAL.void, b.w + 4, 5);
      dot(g, b.x - 1, b.y + 1, PAL.roofEdge, b.w + 2, 2);
      return;
    }
    if (b.kind === "down") {
      box(g, b.x, b.y, b.w, b.h, [PAL.hullEdge, PAL.hullLight, PAL.hull], 0);
      for (let y = b.y + 8; y < b.y + b.h - 8; y += 9) dot(g, b.x + 3, y, PAL.hullDark, b.w - 6, 2);
      dot(g, b.x + 2, b.y + b.h - 5, NEON.rose[1], b.w - 4, 2);
      return;
    }
    dot(g, b.x + 4, 36, PAL.metalDark, 1, b.y - 36);
    dot(g, b.x + b.w - 5, 36, PAL.metalDark, 1, b.y - 36);
    box(g, b.x, b.y, b.w, b.h, [PAL.metalLight, PAL.metalDark, PAL.stoneDark], 0.05);
    dot(g, b.x + 3, b.y + 3, PAL.hullDeep, b.w - 6, b.h - 6);
    for (let k = 0; k < 3; k++) dot(g, b.x + 6, b.y + 8 + k * 7, k ? PAL.hullLight : PAL.rose, b.w - 14 - k * 4, 3);
  });
  // la fábrica, con su techo de vidrio
  box(g, GLASS.x - 14, GLASS.y, 14, 70, [PAL.hullEdge, PAL.hullLight, PAL.hull], 0);
  box(g, GLASS.x + GLASS.w, 34, 80, MAP_H, [PAL.hullEdge, PAL.hullLight, PAL.hull], 0);
});
export const drawRoofs = (g: G) => g.drawImage(still(), 0, 0);
export function drawGlass(g: G, broken: boolean) {
  dot(g, GLASS.x, GLASS.y + 4, PAL.hullDeep, GLASS.w, 80);
  if (broken) return;
  for (let x = 0; x < GLASS.w; x += 15) {
    dot(g, GLASS.x + x, GLASS.y, PAL.sparkDark, 14, 5);
    dot(g, GLASS.x + x + 2, GLASS.y + 1, PAL.sparkLight, 5, 1);
    dot(g, GLASS.x + x + 14, GLASS.y, PAL.metal, 1, 6);
  }
}
export const ROOF_LIGHTS: Light[] = BLOCKS.filter((b) => b.kind !== "up").map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h - 4, r: 24, a: 0.6, tint: "rose" as const }));

/** De cerca son enormes: se ven los pisos, las antenas y las naves chicas que entran y salen. */
export function drawMajestic(g: G, camX: number, t: number) {
  dot(g, 0, 0, PAL.hullVoid, STAGE_W, STAGE_H);
  dot(g, 0, 50, PAL.hullDeep, STAGE_W, 60);
  dot(g, 0, 108, PAL.hullDark, STAGE_W, 60);
  drawStars(g, camX, 0, t);
  for (const [i, x, y, w, f] of [[0, 330, 52, 260, 0.05], [1, -10, 74, 230, 0.07], [2, 560, 66, 300, 0.07], [3, 190, 112, 400, 0.12], [1, 700, 118, 420, 0.12], [0, 900, 60, 300, 0.05]]) drawArk(g, x - camX * f, y + Math.sin(t * 0.3 + i) * 1.4, w, i);
  for (let i = 0; i < 9; i++) {
    const k = (t * (0.05 + rand(i) * 0.05) + rand(i + 5)) % 1;
    const x = i % 2 ? k * 300 - 20 : 280 - k * 300;
    dot(g, x, 20 + rand(i) * 100, PAL.hullEdge, 5, 2);
    dot(g, x + (i % 2 ? -3 : 5), 21 + rand(i) * 100, PAL.spark, 3, 1);
  }
  fade(g, STAGE_W, STAGE_H, 0.08);
}
