import { dot } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import type { View } from "@/game/render";

/** Los bichitos que vienen a ver la luz de b10s. Unos caminan y otros vuelan; al menor susto se van. */

export type Bug = {
  flies: boolean;
  x: number;
  y: number;
  /** Desde dónde viene y hasta dónde se anima. */
  from: number;
  toX: number;
  toY: number;
  /** Segundos desde el golpe hasta que se asoma. */
  wait: number;
  speed: number;
  dir: 1 | -1;
  /** Cuánto se prendió con la energía, 0 a 1. */
  glow: number;
  /** Segundos desde el susto, o -1. */
  scared: number;
  /** Tarda un poco en reaccionar: no se asustan todos juntos. */
  react: number;
  moving: boolean;
  seed: number;
  /** El que se le posa en la cabeza. */
  bold: boolean;
};

const FLEE = { walk: 115, fly: 130 };
const GONE = 1.5;

/** `floor`: de dónde a dónde hay piso. `crown`: la punta de la cabeza. */
export function createBugs(x: number, y: number, floor: [number, number], crown: { x: number; y: number }): Bug[] {
  const bug = (flies: boolean, side: 1 | -1, far: number, toX: number, toY: number, wait: number, i: number, bold = false): Bug => {
    const from = flies ? x + side * far : Math.max(floor[0], Math.min(floor[1], x + side * far));
    return { flies, x: from, y: flies ? y - 34 - (i % 3) * 9 : y, from, toX, toY, wait, speed: flies ? 1 : 26 + (i % 3) * 7, dir: side === 1 ? -1 : 1, glow: 0, scared: -1, react: (i % 4) * 0.06, moving: false, seed: i * 2.7 + 1, bold };
  };
  const walkers = ([[-1, 60, 10, 0.8], [1, 62, 11, 0.9], [-1, 66, 17, 1.2], [1, 70, 18, 1.4], [1, 72, 27, 1.9], [-1, 70, 25, 1.7]] as const).map(([side, far, stop, wait], i) => bug(false, side, far, x + side * stop, y, wait, i));
  const fliers = ([[1, 78, 15, -23, 1.0], [-1, 72, 17, -17, 1.5], [1, 90, 6, -31, 1.9]] as const).map(([side, far, dx, dy, wait], i) => bug(true, side, far, x + side * dx, y + dy, wait, i + 6));
  return [...walkers, ...fliers, bug(true, -1, 80, crown.x, crown.y, 1.5, 9, true)];
}

export function stepBugs(list: Bug[], age: number, t: number, dt: number) {
  for (const b of list) {
    if (age < b.wait) continue;
    b.moving = false;
    if (b.scared >= 0) {
      b.scared += dt;
      const run = b.scared - b.react;
      if (run < 0) continue;
      b.moving = true;
      const away = b.from < b.toX ? -1 : 1;
      b.dir = away;
      b.x += away * (b.flies ? FLEE.fly : FLEE.walk) * dt;
      // el salto del susto y, los que vuelan, para arriba
      if (b.flies) b.y -= 62 * dt;
      b.glow = Math.max(0, b.glow - dt * 1.2);
      continue;
    }
    b.glow = Math.min(1, b.glow + dt * 0.45);
    const dx = b.toX - b.x;
    if (b.flies) {
      const k = Math.min(1, dt * (b.bold ? 2.6 : 1.5));
      const near = Math.abs(dx) < 3 && b.bold ? 0 : 1;
      b.x += dx * k + Math.sin(t * 5 + b.seed) * 14 * near * dt;
      b.y += (b.toY - b.y) * k + Math.cos(t * 7 + b.seed * 2) * 16 * near * dt;
      b.moving = !isPerched(b);
      if (Math.abs(dx) > 2) b.dir = dx > 0 ? 1 : -1;
      if (isPerched(b)) Object.assign(b, { x: b.toX, y: b.toY });
      continue;
    }
    // caminan de a ratos, como dudando
    if (Math.abs(dx) < 1 || Math.sin(t * 3.1 + b.seed) < -0.45) continue;
    b.dir = dx > 0 ? 1 : -1;
    b.x += b.dir * Math.min(Math.abs(dx), b.speed * dt);
    b.moving = true;
  }
}

export const isPerched = (b: Bug) => b.bold && b.scared < 0 && Math.hypot(b.toX - b.x, b.toY - b.y) < 1.2;

export function scareBugs(list: Bug[]) {
  for (const b of list) if (b.scared < 0) b.scared = 0;
}

const outOfSight = (b: Bug, age: number) => age < b.wait || b.scared > GONE;

export function drawBugs(v: View, list: Bug[], age: number) {
  const { g, t } = v;
  for (const b of list) {
    if (outOfSight(b, age)) continue;
    const hop = !b.flies && b.scared >= 0 && b.scared < 0.18 ? Math.round(Math.sin((b.scared / 0.18) * Math.PI) * 4) : 0;
    const x = Math.round(b.x - v.camX);
    const y = Math.round(b.y - v.camY) - hop;
    const lit = b.glow > 0.35;
    if (b.flies) {
      const up = b.moving ? Math.floor(t * 18 + b.seed) % 2 === 0 : Math.floor(t * 2.4) % 2 === 0;
      dot(g, x, y - 1, PAL.barkDark, 1, 2);
      dot(g, x, y, lit ? PAL.mossGlow : PAL.moss);
      for (const s of [-1, 1]) dot(g, x + s, up ? y - 2 : y - 1, PAL.skyLow, 1, up ? 2 : 1);
      continue;
    }
    // escarabajo: caparazón, cabeza, antena y patitas
    const step = b.moving && Math.floor(t * 14 + b.seed) % 2;
    dot(g, x - 2, y - 3, PAL.hullLight, 4, 2);
    dot(g, x - 1, y - 4, PAL.hullEdge, 2, 1);
    dot(g, x - 1, y - 3, lit ? PAL.mossGlow : PAL.moss, 2, 1);
    dot(g, b.dir > 0 ? x + 2 : x - 3, y - 2, PAL.ash);
    dot(g, b.dir > 0 ? x + 3 : x - 4, y - 3, PAL.ash);
    dot(g, x - 2 + (step ? 1 : 0), y - 1, PAL.ash);
    dot(g, x + 1 - (step ? 1 : 0), y - 1, PAL.ash);
  }
}

export const bugLights = (list: Bug[], age: number): Light[] => list.filter((b) => !outOfSight(b, age) && b.glow > 0).map((b) => ({ x: b.x, y: b.y - 2, r: 7 + b.glow * 5, a: 0.35 + b.glow * 0.3, tint: "life" }));
