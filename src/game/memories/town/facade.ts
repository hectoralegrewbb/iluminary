import { box, type Metal } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { G } from "@/game/cutKit";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";

/** Los edificios de antes de la guerra, con gente adentro. Los comparten las memorias de la ciudad. */

/** Hasta dónde baja la pared y a qué altura está la vereda. */
export type Street = { ground: number; h: number };
export type Paint = { wall: string; hi: string; lo: string; trim: string };
export type Tower = { x: number; w: number; top: number; paint: Paint; seed: number; /** Cuántas ventanas están apagadas, de 0 a 1. */ dim?: number; /** La guerra le pasó por encima. */ ruin?: boolean };
export const BRICK: Paint = { wall: PAL.room, hi: PAL.roomLight, lo: PAL.roomDark, trim: PAL.creamDark };
export const TEAL: Paint = { wall: PAL.kioskDark, hi: PAL.kiosk, lo: PAL.tileDark, trim: PAL.tileEdge };
export const SLATE: Paint = { wall: PAL.road, hi: PAL.roadLight, lo: PAL.roadDark, trim: PAL.roadEdge };
export const PLUM: Paint = { wall: PAL.cobble, hi: PAL.cobbleLight, lo: PAL.roomDark, trim: PAL.creamDark };
/** Sale de una pared: `x` es el borde izquierdo e `y`, el piso. */
export type Balcony = { x: number; y: number; w: number };
export type Slab = { x: number; y: number; w: number; h: number };

/** Dónde va cada ventana de una fachada; las usan el dibujo y las luces. */
export function windowsOf(t: Tower, ground: number) {
  const out: { x: number; y: number; on: boolean; k: number }[] = [];
  const n = Math.floor((t.w - 12) / 19);
  const gap = (t.w - n * 11) / (n + 1);
  for (let y = t.top + 14; y < ground - 26; y += 24) for (let i = 0; i < n; i++) {
    const k = rand(i * 7 + y + t.seed * 31);
    out.push({ x: Math.round(t.x + gap + i * (11 + gap)), y, on: k > (t.dim ?? 0.24), k });
  }
  return out;
}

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

export function drawTower(g: G, t: Tower, { ground, h: bottom }: Street) {
  const { x, w, top, paint: p } = t;
  const h = bottom - top;
  dot(g, x - 1, top, PAL.void, w + 2, h);
  dot(g, x, top, p.wall, w, h);
  for (let j = 6; j < h; j += 4) for (let i = (j / 4) % 2 ? 0 : 4; i < w; i += 8) {
    const r = rand(i * 3 + j * 11 + t.seed);
    if (r > 0.72) dot(g, x + i, top + j, r > 0.88 ? p.hi : p.lo, 5, 2);
  }
  dot(g, x, top, p.hi, 2, h);
  dot(g, x + w - 3, top, p.lo, 3, h);
  for (let y = top + 34; y < ground - 26; y += 24) dot(g, x, y, p.lo, w, 1);
  // la cornisa
  dot(g, x - 1, top, PAL.void, w + 2, 7);
  dot(g, x, top, p.trim, w, 2);
  dot(g, x, top + 2, p.hi, w, 3);
  for (let i = 3; i < w - 3; i += 7) dot(g, x + i, top + 5, p.trim, 3, 2);
  windowsOf(t, ground).forEach((q) => drawWindow(g, q.x, q.y, q.on, q.k, p));
  if (t.ruin) breakTower(g, t, ground);
}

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

/** Agujeros por donde se ve el cielo, marcas de fuego y el borde de arriba comido. */
function breakTower(g: G, t: Tower, ground: number) {
  const n = Math.round((t.w * (ground - t.top)) / 3600);
  for (let i = 0; i < n; i++) {
    const [cx, cy] = [t.x + 14 + rand(i + t.seed * 7) * (t.w - 28), t.top + 22 + rand(i * 3 + t.seed) * (ground - t.top - 56)];
    const r = 5 + rand(i + t.seed) * 9;
    for (let j = -r - 3; j <= r + 3; j++) {
      const half = Math.sqrt(Math.max(0, (r + 3) ** 2 - j * j)) + rand(j + i * 9) * 3;
      dot(g, cx - half, cy + j, PAL.void, half * 2, 1);
    }
    for (let j = -r; j <= r; j++) {
      const half = Math.max(0, Math.sqrt(Math.max(0, r * r - j * j)) - rand(j * 2 + i) * 3);
      g.clearRect(Math.round(cx - half), Math.round(cy + j), Math.round(half * 2), 1);
    }
    // el hollín que subió
    for (let k = 0; k < 12; k++) dot(g, cx - r + rand(k + i) * r * 2, cy - r - 2 - rand(k * 3 + i) * 16, PAL.void, 2, 3);
  }
  for (let x = 0; x < t.w; x += 3) if (rand(x + t.seed * 13) > 0.45) g.clearRect(t.x + x, t.top - 1, 3, 1 + Math.floor(rand(x * 3 + t.seed) * 6));
}

/** Los barrotes van adelante de la gente. */
export function drawRail(g: G, b: Balcony) {
  dot(g, b.x, b.y - 9, PAL.metal, b.w, 1);
  for (let i = 0; i < b.w; i += 5) dot(g, b.x + i, b.y - 8, PAL.metalDark, 1, 8);
}

export function drawShops(g: G, towers: Tower[], ground: number, shut = 0.35) {
  for (const t of towers) {
    dot(g, t.x, ground - 26, PAL.void, t.w, 26);
    for (let i = 4, k = 0; i < t.w - 24; i += 29, k++) {
      const lit = rand(k + t.seed * 5) > shut;
      dot(g, t.x + i, ground - 20, lit ? PAL.gold : PAL.stoneDark, 24, 20);
      if (lit) {
        dot(g, t.x + i, ground - 20, PAL.emberHot, 24, 4);
        dot(g, t.x + i, ground - 7, PAL.wood, 24, 7);
        for (let c = 2; c < 22; c += 4) dot(g, t.x + i + c, ground - 11, [PAL.paint, PAL.kiosk, PAL.spark, PAL.cream][(c / 2 + k) % 4], 3, 4);
      } else for (let r = 0; r < 20; r += 3) dot(g, t.x + i, ground - 20 + r, PAL.stone, 24, 1);
      for (let c = 0; c < 26; c += 4) dot(g, t.x + i - 1 + c, ground - 24, (c / 4) % 2 ? PAL.cream : k % 2 ? PAL.kiosk : PAL.paint, 4, 5);
    }
  }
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

export const townLights = (towers: Tower[], ground: number, lamps: number[]): Light[] => [
  ...towers.flatMap((t) => windowsOf(t, ground)).filter((w) => w.on && w.k > 0.5).map((w) => ({ x: w.x + 5, y: w.y + 7, r: 26, a: 0.45, tint: w.k > 0.86 ? "spark" as const : "gold" as const })),
  ...lamps.map((x) => ({ x, y: ground - 34, r: 60, a: 0.7, tint: "ember" as const })),
  ...towers.flatMap((t) => [0.25, 0.75].map((k) => ({ x: t.x + t.w * k, y: ground - 8, r: 44, a: 0.6, tint: "gold" as const }))),
];
