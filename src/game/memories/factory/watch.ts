import type { G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { blocked } from "@/game/memories/factory/plant";
import type { Body } from "@/game/memories/flight/body";
import { drawHunter } from "@/game/memories/war/hunters";
import { PAL } from "@/game/palette";

/** La ronda: van y vienen con un foco. Ven lo que el foco alumbra, y de lejos, cualquier luz prendida. */

const LONG = 88;
const WIDE = 0.4;
/** Desde dónde se nota una luz ajena. */
const FAR = 112;
const PACE = 25;
const ROUNDS = [
  { a: 190, b: 470, y: 258 }, { a: 346, b: 470, y: 118 }, { a: 510, b: 700, y: 104 }, { a: 590, b: 880, y: 250 }, { a: 740, b: 1000, y: 118 }, { a: 930, b: 1160, y: 252 }, { a: 1100, b: 1220, y: 110 }, { a: 1200, b: 1385, y: 246 },
];

export function createWatch() {
  const list = ROUNDS.map((r, i) => ({ ...r, x: i % 2 ? r.b : r.a, dir: (i % 2 ? -1 : 1) as 1 | -1, stop: 0, turn: 0, t: i * 1.7 }));
  /** Cuánto falta para que lo descubran, de 0 a 1. */
  let alert = 0;

  function sees(q: (typeof list)[number], b: Body, light: boolean) {
    const [dx, dy] = [b.x - q.x, b.y - q.y];
    const far = Math.hypot(dx, dy);
    if (far > (light ? FAR : LONG)) return 0;
    const angle = Math.abs(Math.atan2(dy, dx * q.dir) - tilt(q));
    if (angle < WIDE && far < LONG && !blocked(q.x, q.y, b.x, b.y)) return light ? 2.2 : 1.25;
    if (far < 15) return 1.6;
    return light && !blocked(q.x, q.y, b.x, b.y) ? 0.55 : 0;
  }
  const tilt = (q: (typeof list)[number]) => 0.18 + Math.sin(q.t * 0.8) * 0.2;

  function step(b: Body, light: boolean, dt: number) {
    let most = 0;
    for (const q of list) {
      q.t += dt;
      const k = sees(q, b, light);
      most = Math.max(most, k);
      if (k > 0) {
        // se para y mira para ahí
        q.stop = 0.7;
        q.turn += dt;
        if (q.turn > 0.45) q.dir = b.x > q.x ? 1 : -1;
        continue;
      }
      q.turn = 0;
      q.stop -= dt;
      if (q.stop > 0) continue;
      q.x += q.dir * PACE * dt;
      if ((q.dir > 0 && q.x >= q.b) || (q.dir < 0 && q.x <= q.a)) {
        q.dir = q.dir > 0 ? -1 : 1;
        q.stop = 1.1;
      }
    }
    alert = most > 0 ? Math.min(1, alert + most * dt) : Math.max(0, alert - dt * 0.8);
    return alert;
  }

  function draw(g: G, t: number) {
    for (const q of list) drawHunter(g, q.x, q.y + Math.sin(t * 2 + q.a) * 2, t, q.dir);
  }
  /** El foco va encima de la oscuridad: es lo que hay que mirar. */
  function drawCones(g: G, from: number, to: number) {
    for (const q of list) {
      if (q.x < from - LONG || q.x > to + LONG) continue;
      const mid = tilt(q);
      for (let i = -9; i <= 9; i++) {
        const a = mid + (i / 9) * WIDE;
        const [cx, cy] = [Math.cos(a) * q.dir, Math.sin(a)];
        for (let r = 9; r < LONG; r += 3) {
          const [x, y] = [q.x + cx * r, q.y + cy * r];
          if (r % 9 === 0 && blocked(q.x, q.y, x, y)) break;
          if ((Math.round(x) + Math.round(y)) % 2) continue;
          g.globalAlpha = 0.55 * (1 - r / LONG) + (Math.abs(i) === 9 ? 0.2 : 0.06);
          dot(g, x, y, PAL.rose, 2, 1);
        }
      }
      g.globalAlpha = 1;
      if (q.turn > 0) { dot(g, q.x - 1, q.y - 17, PAL.rose, 2, 5); dot(g, q.x - 1, q.y - 11, PAL.rose, 2, 2); }
    }
  }
  const lights = (): Light[] => list.map((q) => ({ x: q.x + q.dir * 34, y: q.y + 8, r: 38, a: 0.5, tint: "rose" as const }));
  return { step, draw, drawCones, lights, alert: () => alert, calm: () => void (alert = 0) };
}
