import { baked, fade, type G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";
import type { Solid } from "@/game/memories/flight/body";
import { BRICK, drawTower, styleAt, townLights, type Tower } from "@/game/memories/town/facade";
import { drawPavement } from "@/game/memories/town/props";
import { drawCurb, drawShops } from "@/game/memories/town/shops";
import { drawRow, drawVeil } from "@/game/memories/town/flyingCity";
import { drawArk } from "@/game/memories/war/fleet";
import { PAL } from "@/game/palette";

/** La avenida hasta la farmacia, a oscuras: las ciudades taparon el cielo y abajo se apaga todo. */

export const MAP_W = 2400;
export const MAP_H = 230;
export const GROUND = 214;
export const HOME = { x: 34, y: 150 };
export const SHOP = 2316;

const TOWERS: Tower[] = [{ x: 0, w: 124, top: 66, paint: BRICK, made: "brick", seed: 13, dim: 0.97 }];
for (let x = 132, i = 1; x < SHOP - 60; i++) {
  const w = 92 + Math.floor(rand(i * 3) * 62);
  TOWERS.push({ x, w: Math.min(w, SHOP - 50 - x), top: 34 + Math.floor(rand(i * 5) * 78), ...styleAt(i), seed: 30 + i, dim: 0.84, roof: true });
  x += w + (i % 3 ? 4 : 26);
}
export const LAMPS = Array.from({ length: 14 }, (_, i) => 190 + i * 158);
const KIOSKS = [330, 1010, 1820].map((x) => ({ x, y: GROUND - 34, w: 30, h: 34 }));
const BUSES = [510, 1320, 2000].map((x) => ({ x, y: GROUND - 32, w: 70, h: 32 }));
const SIGNS = [[258, 112, 34], [424, 134, 28], [628, 104, 36], [764, 130, 26], [926, 108, 34], [1112, 128, 30], [1226, 102, 36], [1470, 122, 34], [1588, 136, 26], [1746, 104, 36], [1900, 130, 30], [2140, 114, 34]].map(([x, y, w]) => ({ x, y, w, h: 17 }));
/** Andamios: de arriba hasta media altura, o del piso para arriba. */
const FRAMES = [{ x: 694, y: 40, w: 9, h: 112 }, { x: 1180, y: 152, w: 9, h: 62 }, { x: 1410, y: 40, w: 9, h: 118 }, { x: 1690, y: 146, w: 9, h: 68 }, { x: 2094, y: 40, w: 9, h: 110 }];
export const SOLIDS: Solid[] = [{ x: -20, y: GROUND, w: MAP_W + 40, h: 40 }, { x: -20, y: 0, w: 24, h: MAP_H }, ...KIOSKS, ...BUSES, ...SIGNS, ...FRAMES];

const still = () => baked("remedio-calle", MAP_W, MAP_H, (g) => {
  TOWERS.forEach((t) => drawTower(g, t, { ground: GROUND, h: MAP_H }));
  drawShops(g, TOWERS, GROUND, 0.86);
  g.globalCompositeOperation = "source-atop";
  fade(g, MAP_W, MAP_H, 0.3);
  g.globalCompositeOperation = "source-over";
  // la ventana de casa
  dot(g, HOME.x - 3, HOME.y - 3, PAL.void, 32, 28);
  dot(g, HOME.x - 1, HOME.y - 1, PAL.creamDark, 28, 24);
  dot(g, HOME.x, HOME.y, PAL.goldDark, 26, 22);
  dot(g, HOME.x - 4, HOME.y + 25, PAL.creamDark, 34, 2);
  for (const k of FRAMES) {
    for (const s of [0, k.w - 2]) dot(g, k.x + s, k.y, PAL.metalDark, 2, k.h);
    for (let j = 0; j < k.h; j += 9) dot(g, k.x, k.y + j, PAL.metal, k.w, 1);
  }
  SIGNS.forEach((s, i) => {
    dot(g, s.x + 3, 44, PAL.stoneDark, 1, s.y - 44);
    dot(g, s.x + s.w - 4, 44, PAL.stoneDark, 1, s.y - 44);
    box(g, s.x, s.y, s.w, s.h, [PAL.stoneEdge, PAL.stoneLight, PAL.stone], 0.05);
    for (let k = 4; k < s.w - 6; k += 5) dot(g, s.x + k, s.y + 6, i % 3 ? PAL.stoneDark : PAL.goldDark, 3, 5);
  });
  for (const k of KIOSKS) {
    box(g, k.x, k.y + 6, k.w, k.h - 6, [PAL.kiosk, PAL.kioskDark, PAL.tileDark], 0);
    dot(g, k.x + 4, k.y + 12, PAL.goldDark, k.w - 8, 9);
    for (let c = 0; c < k.w + 4; c += 5) dot(g, k.x - 2 + c, k.y, (c / 5) % 2 ? PAL.cream : PAL.paint, 5, 7);
  }
  for (const b of BUSES) {
    box(g, b.x, b.y, b.w, b.h - 4, [PAL.roadEdge, PAL.roadLight, PAL.road], 0);
    for (let c = 5; c < b.w - 10; c += 12) { dot(g, b.x + c, b.y + 5, PAL.void, 10, 10); dot(g, b.x + c + 1, b.y + 6, rand(c + b.x) > 0.5 ? PAL.goldDark : PAL.night, 8, 8); }
    for (const c of [10, b.w - 18]) { dot(g, b.x + c, b.y + b.h - 9, PAL.void, 9, 9); dot(g, b.x + c + 3, b.y + b.h - 6, PAL.metalDark, 3, 3); }
  }
  drawPharmacy(g);
  drawPavement(g, MAP_W, GROUND, []);
  drawCurb(g, 130, SHOP - 50, GROUND + 1, 3);
});

function drawPharmacy(g: G) {
  const x = SHOP - 42;
  box(g, x, 84, 126, GROUND - 84, [PAL.glaze, PAL.glazeDark, PAL.tile], 0);
  for (let j = 92; j < GROUND; j += 8) for (let i = (j / 8) % 2 ? 4 : 10; i < 120; i += 12) dot(g, x + i, j, PAL.tileLight, 10, 1);
  // pilastras, una moldura y las vidrieras de los costados
  for (const k of [0, 20, 90, 112]) { dot(g, x + k + 1, 100, PAL.glaze, 5, GROUND - 100); dot(g, x + k + 6, 100, PAL.tileDark, 2, GROUND - 100); }
  dot(g, x + 1, 96, PAL.cream, 124, 2);
  dot(g, x + 1, 98, PAL.tileDark, 124, 2);
  for (const k of [9, 99]) { dot(g, x + k, GROUND - 46, PAL.void, 11, 34); dot(g, x + k + 1, GROUND - 45, PAL.goldDark, 9, 32); for (let j = 0; j < 3; j++) { dot(g, x + k + 1, GROUND - 36 + j * 10, PAL.wood, 9, 1); dot(g, x + k + 3, GROUND - 40 + j * 10, j % 2 ? PAL.spark : PAL.cream, 3, 4); } }
  for (let i = 0; i < 9; i++) dot(g, x + 24 + i * 7, GROUND - 60, i % 2 ? PAL.cream : PAL.spark, 7, 6);
  dot(g, x + 26, GROUND - 52, PAL.void, 60, 52);
  dot(g, x + 28, GROUND - 50, PAL.gold, 56, 50);
  dot(g, x + 28, GROUND - 50, PAL.emberHot, 56, 8);
  for (const j of [36, 24]) { dot(g, x + 30, GROUND - j, PAL.wood, 52, 1); for (let i = 0; i < 9; i++) if (i % 4) dot(g, x + 32 + i * 5, GROUND - j - 5, [PAL.cream, PAL.paint, PAL.spark][i % 3], 3, 5); }
  dot(g, x + 28, GROUND - 13, PAL.woodDark, 56, 13);
  dot(g, x + 28, GROUND - 13, PAL.wood, 56, 2);
}

/** Lo que se ve de la persiana: `down` va de 0 a 1. */
export function drawShutter(g: G, down: number) {
  const x = SHOP - 14;
  const h = Math.round(50 * down);
  for (let j = 0; j < h; j++) dot(g, x, GROUND - 50 + j, j % 4 === 3 ? PAL.metalDark : PAL.metal, 56, 1);
  if (h) dot(g, x, GROUND - 50 + h, PAL.metalLight, 56, 2);
}
export function drawCross(g: G, t: number) {
  const on = Math.sin(t * 3) > -0.6;
  const [x, y] = [SHOP + 14, 108];
  dot(g, x - 9, y - 9, PAL.void, 19, 19);
  dot(g, x - 2, y - 7, on ? PAL.sparkLight : PAL.sparkDark, 5, 15);
  dot(g, x - 7, y - 2, on ? PAL.sparkLight : PAL.sparkDark, 15, 5);
}

/** En la ventana, alguien acostado: por el bulto no se sabe si es chico o grande. */
export function drawBed(g: G, t: number, cough: boolean) {
  const { x, y } = HOME;
  const s = cough ? Math.round(Math.sin(t * 24)) : 0;
  dot(g, x + 1, y + 14, PAL.woodDark, 24, 7);
  dot(g, x + 2, y + 12 + s, PAL.brick, 17, 5);
  dot(g, x + 6, y + 10 + s, PAL.brick, 9, 3);
  dot(g, x + 18, y + 11, PAL.creamDark, 6, 4);
  dot(g, x + 18, y + 9 + s, PAL.roomDark, 5, 4);
  for (const c of [0, 23]) dot(g, x + c, y, PAL.paintDark, 3, 22);
  dot(g, x + 13, y, PAL.void, 1, 22);
}

export function drawFarSky(g: G, camX: number, t: number) {
  dot(g, 0, 0, PAL.void, STAGE_W, STAGE_H);
  dot(g, 0, 60, PAL.hullVoid, STAGE_W, STAGE_H);
  for (let i = 0; i < 9; i++) {
    const x = ((i * 190 - camX * 0.08 + t * (1 + (i % 3) * 0.5)) % 760 + 760) % 760 - 180;
    drawArk(g, x, 22 + (i % 3) * 17, 210 + (i % 3) * 50, i % 4);
  }
  fade(g, STAGE_W, STAGE_H, 0.42);
  drawRow(g, 1, camX * 0.2, 8);
  drawVeil(g, 70, PAL.stoneLight, 0.4);
  drawRow(g, 2, camX * 0.42, 20);
  fade(g, STAGE_W, STAGE_H, 0.3);
}
export const drawStreet = (g: G) => g.drawImage(still(), 0, 0);
export const STREET_LIGHTS: Light[] = [
  ...townLights(TOWERS, GROUND, []).filter((l) => l.r < 40), { x: HOME.x + 13, y: HOME.y + 11, r: 40, a: 0.8, tint: "gold" },
  { x: SHOP + 14, y: 108, r: 46, a: 0.8, tint: "spark" }, { x: SHOP + 14, y: GROUND - 24, r: 58, a: 0.8, tint: "gold" },
];
