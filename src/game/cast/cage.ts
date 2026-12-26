import { drawFlyer } from "@/game/cast/flyerArt";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";

/**
 * La traba donde quedó D33. No tiene llave: se abre dándole luz, o sea quedándose al lado un momento.
 * Con el derrumbe atrás, ese momento es la decisión.
 */

export type Cage = {
  /** Centro y piso. */
  x: number;
  y: number;
  /** Cuánta luz recibió, 0 a 1. */
  fill: number;
  open: boolean;
  /** El derrumbe pasó por encima. */
  lost: boolean;
  /** Segundos desde que se abrió. */
  since: number;
};

const REACH = { x: 20, y: 30 };
const TIME = 0.9;
const LEAK = 0.35;
const W = 26;
const H = 40;

export const createCage = (x: number, y: number): Cage => ({ x, y, fill: 0, open: false, lost: false, since: 0 });

export const cageCore = (c: Cage) => ({ x: c.x, y: c.y - 21 });

export function stepCage(c: Cage, hero: { x: number; y: number }, front: number | null, dt: number): "open" | "fill" | "lost" | null {
  if (c.open) {
    c.since += dt;
    return null;
  }
  if (c.lost) return null;
  if (front !== null && front > c.x) {
    c.lost = true;
    return "lost";
  }
  const near = Math.abs(hero.x - c.x) < REACH.x && hero.y < c.y + 4 && hero.y > c.y - REACH.y;
  c.fill = Math.max(0, Math.min(1, c.fill + (near ? dt / TIME : -dt * LEAK)));
  if (c.fill >= 1) {
    c.open = true;
    return "open";
  }
  return near ? "fill" : null;
}

export function drawCage(g: CanvasRenderingContext2D, c: Cage, x: number, y: number, t: number, hero: { x: number; y: number }) {
  const left = x - W / 2;
  const top = y - H;
  const n = NEON.gold;
  dot(g, left, y - 5, PAL.hullVoid, W, 5);
  dot(g, left + 1, y - 4, PAL.hullLight, W - 2, 3);
  dot(g, left + 1, y - 4, PAL.hullEdge, W - 2, 1);
  dot(g, left, top, PAL.hullVoid, W, 5);
  dot(g, left + 1, top + 1, PAL.hullLight, W - 2, 3);
  // medidor: se llena con la luz de b10s
  const lit = Math.round((W - 6) * (c.open ? 1 : c.fill));
  dot(g, left + 3, y - 3, PAL.hullDark, W - 6, 1);
  if (lit) dot(g, left + 3, y - 3, n[2], lit, 1);
  if (c.open || c.lost) {
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) dot(g, x + s * (W / 2 - 3), top + 5 + i, PAL.hullEdge, 1, 1);
    if (c.lost) for (let i = 0; i < 7; i++) dot(g, left + rand(i) * W, y - 8 - rand(i + 3) * 14, PAL.hullDark, 5, 4);
    return;
  }
  // D33 adentro, apurado
  const jolt = Math.sin(t * 31) > 0.7 ? 1 : 0;
  const dx = hero.x - c.x;
  drawFlyer(g, { x: x + jolt, y: y - 21 + Math.sin(t * 5), lookX: Math.max(-1, Math.min(1, dx / 40)), lookY: 0, eye: Math.abs(dx) < 90 ? "wide" : "open", light: 0.3 + c.fill * 0.7, drag: 0, rotors: Math.sin(t * 9) > 0 }, t);
  // barrotes de luz: se cortan a medida que se llena
  for (let b = 0; b < 5; b++) {
    const bx = left + 3 + b * 5;
    for (let j = 0; j < H - 10; j++) {
      const holds = rand(b * 13 + j) > c.fill;
      if (holds && (j + Math.floor(t * 18) + b * 3) % 5) dot(g, bx, top + 5 + j, (j + b) % 7 ? n[1] : n[3]);
    }
  }
}

export const cageLight = (c: Cage): Light[] => (c.lost ? [] : [{ x: c.x, y: c.y - 20, r: c.open ? 22 : 38 + c.fill * 22, a: 0.6, tint: "gold" }]);
