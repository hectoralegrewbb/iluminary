import { baked, type G } from "@/game/cutKit";
import { box, gear, type Metal } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import { remainArt } from "@/game/decor/remainsArt";
import type { Solid } from "@/game/memories/flight/body";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";
import { PAL } from "@/game/palette";

/** La planta de b10s, rota y a oscuras: dos pisos, tabiques con pasos y máquinas para esconderse. */

export const MAP_W = 1560;
export const MAP_H = 320;
export const FLOOR = 296;
export const DECK = 168;
const STEEL: Metal = [PAL.hullEdge, PAL.hullLight, PAL.hull];
const DARK: Metal = [PAL.hullLight, PAL.hull, PAL.hullDark];
const RUST: Metal = [PAL.rustLight, PAL.rust, PAL.brick];

const DECKS: Solid[] = [[0, 250], [330, 310], [720, 290], [1090, 470]].map(([x, w]) => ({ x, y: DECK, w, h: 9 }));
/** Tabiques: siempre dejan un paso. */
const WALLS: Solid[] = [
  { x: 484, y: 18, w: 9, h: 92 }, { x: 860, y: 18, w: 9, h: 84 }, { x: 1236, y: 72, w: 9, h: 96 }, { x: 1400, y: 18, w: 160, h: 150 },
  { x: 164, y: 177, w: 9, h: 64 }, { x: 556, y: 226, w: 9, h: 70 }, { x: 900, y: 177, w: 9, h: 62 }, { x: 1176, y: 232, w: 9, h: 64 }, { x: 1400, y: 177, w: 9, h: 60 },
];
/** La puerta del último cuarto. */
export const GATE: Solid = { x: 1400, y: 237, w: 9, h: 59 };
/** Máquinas: tapan la vista. */
const CRATES: Solid[] = [
  { x: 356, y: 138, w: 26, h: 30 }, { x: 560, y: 134, w: 28, h: 34 }, { x: 742, y: 140, w: 26, h: 28 }, { x: 944, y: 136, w: 26, h: 32 }, { x: 1110, y: 138, w: 24, h: 30 }, { x: 1300, y: 136, w: 28, h: 32 },
  { x: 318, y: 264, w: 28, h: 32 }, { x: 500, y: 266, w: 24, h: 30 }, { x: 676, y: 262, w: 30, h: 34 }, { x: 836, y: 266, w: 24, h: 30 }, { x: 1010, y: 262, w: 28, h: 34 }, { x: 1250, y: 264, w: 26, h: 32 },
];
export const SOLIDS: Solid[] = [{ x: 0, y: -20, w: MAP_W, h: 38 }, { x: 0, y: FLOOR, w: MAP_W, h: 60 }, { x: -20, y: 0, w: 28, h: MAP_H }, { x: MAP_W - 8, y: 0, w: 40, h: MAP_H }, ...DECKS, ...WALLS, ...CRATES, GATE];

/** Las diez cápsulas. La última está sola. */
export const PODS = [
  { x: 210, y: DECK }, { x: 60, y: FLOOR }, { x: 250, y: FLOOR }, { x: 420, y: DECK }, { x: 460, y: FLOOR }, { x: 616, y: DECK }, { x: 790, y: FLOOR }, { x: 820, y: DECK }, { x: 1110, y: FLOOR }, { x: 1492, y: FLOOR },
];

const still = () => baked("fabrica-planta", MAP_W, MAP_H, (g) => {
  // el fondo: chapas, ventanas de control rotas y engranajes parados
  dot(g, 0, 0, PAL.hullDeep, MAP_W, MAP_H);
  for (let x = 0; x < MAP_W; x += 38) for (let y = 18; y < MAP_H; y += 32) {
    const r = rand(x * 0.3 + y);
    dot(g, x, y, r > 0.8 ? PAL.hullVoid : PAL.hullDeep, 37, 31);
    dot(g, x, y, PAL.hullDark, 37, 1);
    dot(g, x, y, PAL.hullDark, 1, 31);
    if (r > 0.86) for (let i = 0; i < 4; i++) dot(g, x + 6, y + 6 + i * 5, i % 2 ? PAL.hullDark : PAL.stoneDark, 26, 3);
  }
  for (let i = 0; i < 11; i++) gear(g, 90 + i * 142, i % 2 ? 236 : 92, 15 + (i % 3) * 5, DARK);
  // caños
  for (const y of [34, 190]) for (let x = 0; x < MAP_W; x += 60) { box(g, x, y, 61, 8, DARK, 0.08); dot(g, x + 28, y - 1, PAL.hullLight, 4, 10); }
  // la cinta de montaje, cortada
  for (const [x, w, y] of [[330, 300, DECK], [730, 270, DECK], [20, 220, FLOOR], [600, 260, FLOOR]] as const) {
    dot(g, x, y - 5, PAL.void, w, 5);
    dot(g, x, y - 4, PAL.metalDark, w, 2);
    for (let i = 4; i < w; i += 11) dot(g, x + i, y - 3, PAL.metal, 4, 3);
  }
  for (const s of [...DECKS, { x: 0, y: FLOOR, w: MAP_W, h: 24 }, { x: 0, y: 0, w: MAP_W, h: 18 }]) {
    dot(g, s.x, s.y, PAL.void, s.w, s.h);
    dot(g, s.x, s.y, PAL.hullLight, s.w, 1);
    dot(g, s.x, s.y + 1, PAL.hull, s.w, s.h - 3);
    for (let i = 6; i < s.w; i += 22) dot(g, s.x + i, s.y + 3, PAL.hullDark, 14, 2);
  }
  for (const w of WALLS) box(g, w.x, w.y, w.w, w.h, STEEL, 0.05);
  CRATES.forEach((c, i) => {
    box(g, c.x, c.y, c.w, c.h, i % 3 ? DARK : RUST, 0.1);
    dot(g, c.x + 4, c.y + 5, PAL.hullVoid, c.w - 8, 8);
    for (let k = 0; k < 3; k++) dot(g, c.x + 6 + k * 6, c.y + 8, k === i % 3 ? PAL.roseDark : PAL.stoneDark, 3, 2);
    dot(g, c.x + 5, c.y + 18, PAL.stoneDark, c.w - 10, 2);
  });
  const walker = remainArt("walker");
  g.drawImage(walker.right, 1180, DECK - walker.h + 1);
  const sit = remainArt("sitting");
  for (const [x, y] of [[300, FLOOR], [650, FLOOR], [1000, DECK], [1330, FLOOR]]) g.drawImage(sit.left, x, y - sit.h + 1);
  // por donde cayó
  g.clearRect(40, 0, 44, 18);
  for (let i = 0; i < 9; i++) dot(g, 40 + rand(i) * 42, 16 + rand(i + 2) * 4, PAL.hullLight, 3, 2);
});
export const drawPlant = (g: G) => g.drawImage(still(), 0, 0);
export function drawGate(g: G, open: number) {
  const h = Math.round(GATE.h * (1 - open));
  if (h > 2) box(g, GATE.x, 237, GATE.w, h, [PAL.line, PAL.lineDark, PAL.brick], 0);
}
export function drawOutside(g: G) {
  dot(g, 0, 0, PAL.hullDark, STAGE_W, STAGE_H);
}

/** Hay algo sólido entre los dos puntos. */
export function blocked(x0: number, y0: number, x1: number, y1: number): boolean {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4);
  for (let i = 1; i < n; i++) {
    const [x, y] = [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n];
    if (SOLIDS.some((s) => x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h)) return true;
  }
  return false;
}
