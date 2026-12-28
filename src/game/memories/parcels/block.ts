import { baked, type G } from "@/game/cutKit";
import { box, type Metal } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import type { Solid } from "@/game/memories/flight/body";
import { PAL } from "@/game/palette";

/** La manzana donde reparte D33: cuatro edificios con gente adentro, un pasaje angosto y una avenida. */

export const MAP_W = 880;
export const MAP_H = 420;
export const GROUND = 404;

type Paint = { wall: string; hi: string; lo: string; trim: string };
type Tower = { x: number; w: number; top: number; paint: Paint; seed: number };
const BRICK: Paint = { wall: PAL.room, hi: PAL.roomLight, lo: PAL.roomDark, trim: PAL.creamDark };
const TEAL: Paint = { wall: PAL.kioskDark, hi: PAL.kiosk, lo: PAL.tileDark, trim: PAL.tileEdge };
const SLATE: Paint = { wall: PAL.road, hi: PAL.roadLight, lo: PAL.roadDark, trim: PAL.roadEdge };
const PLUM: Paint = { wall: PAL.cobble, hi: PAL.cobbleLight, lo: PAL.roomDark, trim: PAL.creamDark };
const TOWERS: Tower[] = [
  { x: 0, w: 124, top: 310, paint: PLUM, seed: 1 },
  { x: 254, w: 118, top: 196, paint: BRICK, seed: 2 },
  { x: 448, w: 126, top: 118, paint: SLATE, seed: 3 },
  { x: 722, w: 158, top: 236, paint: TEAL, seed: 4 },
];

/** Los balcones salen de una pared: `x` es el borde izquierdo e `y`, el piso. */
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

const METAL: Metal = [PAL.metalLight, PAL.metal, PAL.metalDark];
/** Dónde va cada ventana de una fachada; las usan el dibujo y las luces. */
function windowsOf(t: Tower) {
  const out: { x: number; y: number; on: boolean; k: number }[] = [];
  const n = Math.floor((t.w - 12) / 19);
  const gap = (t.w - n * 11) / (n + 1);
  for (let y = t.top + 14; y < GROUND - 26; y += 24) for (let i = 0; i < n; i++) {
    const k = rand(i * 7 + y + t.seed * 31);
    out.push({ x: Math.round(t.x + gap + i * (11 + gap)), y, on: k > 0.24, k });
  }
  return out;
}
const WINDOWS = TOWERS.map(windowsOf);

function drawWindow(g: G, x: number, y: number, on: boolean, k: number, p: Paint) {
  dot(g, x - 1, y - 1, PAL.void, 13, 16);
  dot(g, x - 1, y + 15, p.trim, 13, 1);
  if (!on) {
    dot(g, x, y, PAL.night, 11, 14);
    dot(g, x + 1, y + 1, PAL.stoneDark, 4, 5);
  } else {
    dot(g, x, y, k > 0.86 ? PAL.sparkDark : PAL.goldDark, 11, 14);
    dot(g, x + 1, y + 1, k > 0.86 ? PAL.sparkLight : PAL.gold, 9, 9);
    dot(g, x + 1, y + 1, k > 0.86 ? PAL.bone : PAL.emberHot, 9, 3);
    // adentro hay alguien viviendo: cortina, planta, una persona o un estante
    const kind = Math.floor(k * 40) % 4;
    if (kind === 0) for (const c of [0, 9]) dot(g, x + c, y, PAL.paint, 2, 12);
    if (kind === 1) { dot(g, x + 4, y + 6, PAL.kiosk, 4, 4); dot(g, x + 5, y + 10, PAL.brick, 2, 3); }
    if (kind === 2) { dot(g, x + 4, y + 4, PAL.woodDark, 3, 3); dot(g, x + 3, y + 7, PAL.stoneDark, 5, 7); }
    if (kind === 3) { dot(g, x + 1, y + 8, PAL.woodDark, 9, 1); for (const c of [2, 4, 7]) dot(g, x + c, y + 5, c === 4 ? PAL.paint : PAL.kiosk, 1, 3); }
  }
  dot(g, x + 5, y, PAL.void, 1, 14);
}

function drawTower(g: G, t: Tower, windows: ReturnType<typeof windowsOf>) {
  const { x, w, top, paint: p } = t;
  const h = MAP_H - top;
  dot(g, x - 1, top, PAL.void, w + 2, h);
  dot(g, x, top, p.wall, w, h);
  for (let j = 6; j < h; j += 4) for (let i = (j / 4) % 2 ? 0 : 4; i < w; i += 8) {
    const r = rand(i * 3 + j * 11 + t.seed);
    if (r > 0.72) dot(g, x + i, top + j, r > 0.88 ? p.hi : p.lo, 5, 2);
  }
  dot(g, x, top, p.hi, 2, h);
  dot(g, x + w - 3, top, p.lo, 3, h);
  for (let y = top + 34; y < GROUND - 26; y += 24) dot(g, x, y, p.lo, w, 1);
  // la cornisa
  dot(g, x - 1, top, PAL.void, w + 2, 7);
  dot(g, x, top, p.trim, w, 2);
  dot(g, x, top + 2, p.hi, w, 3);
  for (let i = 3; i < w - 3; i += 7) dot(g, x + i, top + 5, p.trim, 3, 2);
  windows.forEach((q) => drawWindow(g, q.x, q.y, q.on, q.k, p));
}

/** Planta baja: persianas, un kiosco abierto y una puerta. */
function drawShops(g: G) {
  for (const t of TOWERS) {
    dot(g, t.x, GROUND - 26, PAL.void, t.w, 26);
    for (let i = 4, k = 0; i < t.w - 24; i += 29, k++) {
      const lit = rand(k + t.seed * 5) > 0.35;
      dot(g, t.x + i, GROUND - 20, lit ? PAL.gold : PAL.stoneDark, 24, 20);
      if (lit) {
        dot(g, t.x + i, GROUND - 20, PAL.emberHot, 24, 4);
        dot(g, t.x + i, GROUND - 7, PAL.wood, 24, 7);
        for (let c = 2; c < 22; c += 4) dot(g, t.x + i + c, GROUND - 11, [PAL.paint, PAL.kiosk, PAL.spark, PAL.cream][(c / 2 + k) % 4], 3, 4);
      } else for (let r = 0; r < 20; r += 3) dot(g, t.x + i, GROUND - 20 + r, PAL.stone, 24, 1);
      for (let c = 0; c < 26; c += 4) dot(g, t.x + i - 1 + c, GROUND - 24, (c / 4) % 2 ? PAL.cream : k % 2 ? PAL.kiosk : PAL.paint, 4, 5);
    }
  }
}

function drawRoofs(g: G) {
  for (const k of TANKS) {
    for (const s of [2, k.w - 5]) dot(g, k.x + s, k.y + k.h - 6, PAL.metalDark, 3, 6);
    box(g, k.x, k.y, k.w, k.h - 5, [PAL.woodLight, PAL.wood, PAL.woodDark], 0);
    for (const y of [5, 12]) dot(g, k.x + 1, k.y + y, PAL.woodDark, k.w - 2, 1);
  }
  // antenas, un cantero y la baranda
  for (const [x, y, h] of [[20, 310, 22], [300, 196, 18], [560, 118, 30], [800, 236, 24]]) {
    dot(g, x, y - h, PAL.metalDark, 1, h);
    for (const q of [0, 4, 8]) dot(g, x - 4 + q / 4, y - h + q, PAL.metal, 9 - q / 2, 1);
  }
  for (const [x, y, w] of [[258, 196, 26], [496, 118, 28], [768, 236, 34]]) {
    box(g, x, y - 6, w, 6, [PAL.brickLight, PAL.brick, PAL.roomDark], 0);
    for (let i = 1; i < w - 1; i++) dot(g, x + i, y - 7 - rand(i + x) * 6, rand(i * 3 + x) > 0.8 ? PAL.gold : rand(i) > 0.5 ? PAL.barkLight : PAL.bark, 1, 7);
  }
}

function drawBalcony(g: G, b: (typeof BALCONIES)[number]) {
  dot(g, b.x - 1, b.y - 1, PAL.void, b.w + 2, 6);
  dot(g, b.x, b.y, PAL.creamDark, b.w, 4);
  dot(g, b.x, b.y, PAL.cream, b.w, 1);
  for (let i = 0; i < 6; i++) dot(g, b.x + 5 + i, b.y + 5 + i, PAL.metalDark, 2, 1);
}

const still = () => baked("reparto-manzana", MAP_W, MAP_H, (g) => {
  TOWERS.forEach((t, i) => drawTower(g, t, WINDOWS[i]));
  drawShops(g);
  drawRoofs(g);
  BALCONIES.forEach((b) => drawBalcony(g, b));
  for (const u of UNITS) {
    box(g, u.x, u.y, u.w, u.h, METAL, 0);
    dot(g, u.x + 3, u.y + 3, PAL.night, u.w - 6, u.h - 6);
  }
  dot(g, 0, GROUND, PAL.void, MAP_W, 16);
  dot(g, 0, GROUND + 1, PAL.roadEdge, MAP_W, 1);
  dot(g, 0, GROUND + 2, PAL.roadLight, MAP_W, 4);
  for (let i = 0; i < MAP_W; i += 12) dot(g, i, GROUND + 2, PAL.road, 1, 4);
  dot(g, 0, GROUND + 6, PAL.roadDark, MAP_W, 10);
  for (const x of LAMPS) {
    dot(g, x, GROUND - 44, PAL.metalDark, 2, 44);
    dot(g, x - 5, GROUND - 45, PAL.metal, 12, 2);
    dot(g, x - 4, GROUND - 43, PAL.emberHot, 10, 2);
  }
});

export const drawBlock = (g: G) => g.drawImage(still(), 0, 0);

/** Los barrotes van adelante de la gente. */
export function drawRails(g: G) {
  for (const b of BALCONIES) {
    dot(g, b.x, b.y - 9, PAL.metal, b.w, 1);
    for (let i = 0; i < b.w; i += 5) dot(g, b.x + i, b.y - 8, PAL.metalDark, 1, 8);
  }
}

export const BLOCK_LIGHTS: Light[] = [
  ...WINDOWS.flat().filter((w) => w.on && w.k > 0.5).map((w) => ({ x: w.x + 5, y: w.y + 7, r: 26, a: 0.45, tint: w.k > 0.86 ? "spark" as const : "gold" as const })),
  ...LAMPS.map((x) => ({ x, y: GROUND - 34, r: 60, a: 0.7, tint: "ember" as const })),
  ...TOWERS.flatMap((t) => [0.25, 0.75].map((k) => ({ x: t.x + t.w * k, y: GROUND - 8, r: 44, a: 0.6, tint: "gold" as const }))),
];
