import { baked, fade, type G } from "@/game/cutKit";
import { box, moss } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import { remainArt } from "@/game/decor/remainsArt";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";
import type { Solid } from "@/game/memories/flight/body";
import { drawStrata, wallAt } from "@/game/memories/flood/strata";
import { BRICK, SLATE, drawTower } from "@/game/memories/town/facade";
import { drawPavement } from "@/game/memories/town/props";
import { drawRow, drawVeil } from "@/game/memories/town/flyingCity";
import { drawArk, drawRubble } from "@/game/memories/war/fleet";
import { PAL } from "@/game/palette";

/** El cráter, muchos años después: raíces, caños que pierden y, arriba, lo que quedó de la cuadra. */

export const MAP_W = 340;
export const MAP_H = 980;
export const STREET = 190;
export const FLOOR = 950;
const LEFT = 100;
const RIGHT = 250;
export const HOME = { x: 42, y: 104 };
/** Dónde se apoya la caja: el marco de la ventana. */
export const SILL = { x: 55, y: HOME.y + 25 };

type Kind = "slab" | "pipe" | "beam";
export const LEDGES: { x: number; y: number; w: number; kind: Kind }[] = [
  { x: 100, y: 896, w: 46, kind: "slab" }, { x: 204, y: 840, w: 46, kind: "slab" }, { x: 148, y: 784, w: 42, kind: "beam" }, { x: 100, y: 728, w: 42, kind: "slab" },
  { x: 198, y: 670, w: 52, kind: "pipe" }, { x: 100, y: 614, w: 40, kind: "pipe" }, { x: 158, y: 558, w: 44, kind: "beam" }, { x: 206, y: 502, w: 44, kind: "pipe" },
  { x: 100, y: 446, w: 46, kind: "slab" }, { x: 166, y: 390, w: 38, kind: "beam" }, { x: 202, y: 334, w: 48, kind: "slab" }, { x: 100, y: 278, w: 44, kind: "slab" }, { x: 210, y: 230, w: 40, kind: "slab" },
];
export const SOLIDS: Solid[] = [
  { x: -40, y: STREET, w: LEFT + 40, h: MAP_H }, { x: RIGHT, y: STREET, w: 200, h: MAP_H }, { x: 0, y: FLOOR, w: MAP_W, h: 60 },
  ...LEDGES.map((l) => ({ x: l.x, y: l.y, w: l.w, h: 5, top: true })), { x: HOME.x - 6, y: SILL.y, w: 38, h: 3, top: true },
];
/** El farol de la noche del despegue, apagado. */
export const LAMP = { x: 232, y: 334 };
const SPOUTS = [{ x: 104, y: 640, s: 1 }, { x: 246, y: 540, s: -1 }, { x: 104, y: 372, s: 1 }];

const still = () => baked("agua-pozo", MAP_W, MAP_H, (g) => {
  // el corte de la tierra; el hueco del cráter queda más hundido que los costados
  drawStrata(g, MAP_W);
  g.fillStyle = PAL.void;
  g.globalAlpha = 0.46;
  g.fillRect(LEFT, STREET, RIGHT - LEFT, MAP_H);
  g.globalAlpha = 1;
  for (let y = STREET; y < MAP_H; y++) {
    const [hi, mid] = wallAt(y);
    const a = LEFT - Math.round(rand(Math.floor(y / 6)) * 5);
    const b = RIGHT + Math.round(rand(Math.floor(y / 5) + 7) * 5);
    // el borde roto, y la sombra que hace sobre el fondo
    dot(g, a, y, PAL.void, LEFT - a, 1);
    dot(g, a - 3, y, mid, 3, 1);
    dot(g, a - 2, y, hi, 2, 1);
    dot(g, b, y, hi, 2, 1);
    dot(g, b + 2, y, mid, 2, 1);
    for (let i = 0; i < 14; i++) if ((i + y) % 2 === 0 || i < 6) { dot(g, LEFT + i, y, PAL.void); dot(g, RIGHT - 1 - i, y, PAL.void); }
  }
  // raíces que bajaron a buscar agua
  for (let i = 0; i < 9; i++) {
    let x = LEFT + 8 + rand(i) * 134;
    for (let y = STREET; y < STREET + 60 + rand(i * 3) * 260; y++) { x += (rand(y * 0.3 + i * 9) - 0.5) * 1.1; dot(g, x, y, y % 5 ? PAL.bark : PAL.barkLight); }
  }
  for (const s of SPOUTS) { box(g, s.s > 0 ? 84 : 238, s.y - 5, 26, 10, [PAL.rustLight, PAL.rust, PAL.brick], 0.2); dot(g, s.s > 0 ? 108 : 239, s.y - 3, PAL.void, 2, 6); }
  LEDGES.forEach((l, i) => {
    dot(g, l.x - 1, l.y - 1, PAL.void, l.w + 2, 8);
    if (l.kind === "slab") {
      box(g, l.x, l.y, l.w, 7, [wallAt(l.y)[0], wallAt(l.y)[1], PAL.stoneDark], 0.08);
      moss(g, l.x + 6 + rand(i) * 10, l.y, 14);
    } else if (l.kind === "pipe") {
      box(g, l.x, l.y, l.w, 7, [PAL.metal, PAL.metalDark, PAL.stoneDark], 0.25);
      dot(g, l.x + (i % 2 ? 0 : l.w - 5), l.y - 1, PAL.metal, 5, 9);
    } else {
      dot(g, l.x, l.y, PAL.rustLight, l.w, 1);
      dot(g, l.x, l.y + 1, PAL.rust, l.w, 2);
      dot(g, l.x, l.y + 4, PAL.brick, l.w, 2);
      for (const c of [4, l.w - 5]) for (let y = l.y - 1; y > l.y - 54; y -= 2) dot(g, l.x + c, y, PAL.metalDark);
    }
  });
  const sit = remainArt("sitting");
  g.drawImage(sit.right, 108, 728 - sit.h + 1);
  g.drawImage(sit.left, 226, 502 - sit.h + 1);
  const hand = remainArt("hand");
  g.drawImage(hand.right, 196, FLOOR - hand.h + 6);
  drawRubble(g, 110, FLOOR + 2, 60, 8);
  // el farol
  dot(g, LAMP.x - 4, LAMP.y - 11, PAL.void, 9, 11);
  dot(g, LAMP.x - 3, LAMP.y - 10, PAL.woodDark, 7, 9);
  dot(g, LAMP.x - 3, LAMP.y - 9, PAL.stoneLight, 7, 7);
  dot(g, LAMP.x - 2, LAMP.y - 8, PAL.stone, 3, 5);
  // la cuadra
  g.clearRect(0, 0, MAP_W, STREET);
  const place = { ground: STREET, h: STREET + 2 };
  drawTower(g, { x: 0, w: 100, top: 58, paint: BRICK, made: "brick", seed: 12, dim: 2, ruin: true }, place);
  drawTower(g, { x: 258, w: 82, top: 96, paint: SLATE, made: "panel", seed: 71, dim: 2, ruin: true, roof: true }, place);
  g.globalCompositeOperation = "source-atop";
  fade(g, MAP_W, STREET, 0.2);
  g.globalCompositeOperation = "source-over";
  const { x, y } = HOME;
  dot(g, x - 3, y - 3, PAL.void, 32, 28);
  dot(g, x - 1, y - 1, PAL.creamDark, 28, 24);
  dot(g, x, y, PAL.night, 26, 22);
  dot(g, x, y, PAL.paintDark, 3, 15);
  dot(g, x + 21, y, PAL.paintDark, 5, 9);
  dot(g, x + 13, y, PAL.void, 1, 22);
  dot(g, x - 6, SILL.y, PAL.creamDark, 38, 3);
  dot(g, x - 6, SILL.y, PAL.cream, 38, 1);
  drawPavement(g, MAP_W, STREET, []);
  g.clearRect(LEFT, STREET - 1, RIGHT - LEFT, 2);
  for (let i = LEFT; i < RIGHT; i++) { const [, , lo] = wallAt(STREET); dot(g, i, STREET, lo, 1, 20); }
  g.globalAlpha = 0.35;
  dot(g, LEFT, STREET, PAL.void, RIGHT - LEFT, 20);
  g.globalAlpha = 1;
  drawRubble(g, 254, STREET + 2, 50, 3);
  drawRubble(g, 62, STREET + 2, 34, 6);
});
export const drawShaft = (g: G) => g.drawImage(still(), 0, 0);

/** Los caños que pierden, el agua que sube y la lluvia de la calle. */
export function drawWater(g: G, level: number, t: number, front: boolean) {
  if (!front) {
    for (const s of SPOUTS) for (let y = s.y; y < Math.min(level, s.y + 330); y++) {
      const out = Math.min(9, Math.sqrt(y - s.y) * 1.6);
      if ((y - Math.floor(t * 110) + 900) % 13 < 9) dot(g, (s.s > 0 ? 109 : 238) + s.s * out + Math.sin(y * 0.2 + t * 6) * 0.8, y, (y + Math.floor(t * 60)) % 7 ? PAL.waterLight : PAL.sparkLight, 2, 1);
    }
    return;
  }
  g.globalAlpha = 0.62;
  dot(g, LEFT, level, PAL.water, RIGHT - LEFT, 14);
  dot(g, LEFT, level + 14, PAL.waterDeep, RIGHT - LEFT, MAP_H - level);
  g.globalAlpha = 1;
  for (let x = LEFT; x < RIGHT; x += 3) dot(g, x, level + Math.round(Math.sin(x * 0.12 + t * 2.4)), (x + Math.floor(t * 8)) % 11 ? PAL.waterLight : PAL.sparkLight, 3, 1);
}
export function drawRain(g: G, camX: number, camY: number, t: number) {
  for (let i = 0; i < 70; i++) {
    const x = camX + ((rand(i) * 300 + t * 24) % 270) - 6;
    const y = camY + ((rand(i + 3) * 200 + t * (190 + rand(i * 2) * 70)) % 170) - 10;
    if (y < STREET || (x > LEFT && x < RIGHT)) dot(g, x, y, i % 4 ? PAL.stoneLight : PAL.sparkDark, 1, 4);
  }
}
export function drawLateSky(g: G, camX: number, camY: number, t: number) {
  dot(g, 0, 0, PAL.void, STAGE_W, STAGE_H);
  if (camY > STREET + 10) return;
  dot(g, 0, 50, PAL.hullVoid, STAGE_W, STAGE_H);
  for (let i = 0; i < 5; i++) drawArk(g, ((i * 150 + t * 1.2) % 640) - 150 - camX * 0.05, 20 + (i % 2) * 18 - camY * 0.1, 250 + (i % 3) * 40, i % 4);
  fade(g, STAGE_W, STAGE_H, 0.3);
  drawVeil(g, 62 - camY * 0.2, PAL.hull, 0.6);
  drawRow(g, 1, 60 + camX * 0.1, 40 - camY * 0.3);
  drawVeil(g, 84 - camY * 0.3, PAL.stoneLight, 0.45);
  drawRow(g, 2, 20 + camX * 0.3, 62 - camY * 0.5);
  fade(g, STAGE_W, STAGE_H, 0.2);
}
