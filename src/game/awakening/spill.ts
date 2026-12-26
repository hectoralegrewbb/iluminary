import { dot } from "@/game/decor/kit";
import type { Life } from "@/game/life";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import type { View } from "@/game/render";

/**
 * La energía que se le derrama a b10s al caer. Cada planta dormida cerca recibe su gota, que es la que
 * la despierta; las que sobran quedan en el piso y se apagan.
 */

type Drop = { x0: number; y0: number; x1: number; y1: number; /** Alto del salto. */ arc: number; /** Segundos para salir. */ wait: number; time: number; age: number; /** Luz que le queda después de llegar. */ rest: number; feeds: boolean };

export type Spill = { x: number; y: number; age: number; drops: Drop[] };

const REACH = 92;
const LOOSE = 9;
const FRONT_SPEED = 95;
const FRONT_REACH = 104;

export function createSpill(x: number, y: number, life: Life[], floor: [number, number]): Spill {
  const drop = (x1: number, y1: number, feeds: boolean, n: number): Drop => {
    const far = Math.abs(x1 - x);
    return { x0: x, y0: y - 5, x1, y1, arc: 14 + far * 0.22 + (n % 3) * 5, wait: (n % 4) * 0.03, time: 0.5 + far * 0.0075, age: 0, rest: feeds ? 0.5 : 1.6 + (n % 4) * 0.5, feeds };
  };
  const fed = life.filter((l) => !l.awake && Math.abs(l.x - x) < REACH && Math.abs(l.y - y) < 24).map((l, i) => drop(l.x + 2, l.y - 2, true, i));
  const loose = Array.from({ length: LOOSE }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return drop(Math.max(floor[0], Math.min(floor[1], x + side * (10 + i * 7 + (i % 3) * 4))), y - 1, false, i + 5);
  });
  return { x, y, age: 0, drops: [...fed, ...loose] };
}

/** Avanza y devuelve las gotas que llegaron en este cuadro. */
export function stepSpill(s: Spill, dt: number): { x: number; y: number; feeds: boolean }[] {
  s.age += dt;
  const landed: { x: number; y: number; feeds: boolean }[] = [];
  for (const d of s.drops) {
    const before = d.age - d.wait;
    d.age += dt;
    if (before < d.time && d.age - d.wait >= d.time) landed.push({ x: d.x1, y: d.y1, feeds: d.feeds });
  }
  return landed;
}

/** Hasta dónde llegó la ola de luz que corre por el piso. */
export const frontOf = (s: Spill) => Math.min(FRONT_REACH, s.age * FRONT_SPEED);

const flying = (d: Drop) => Math.max(0, Math.min(1, (d.age - d.wait) / d.time));
/** Cuánta luz le queda: entera en el aire, se apaga en el piso. */
const strength = (d: Drop) => Math.max(0, 1 - Math.max(0, d.age - d.wait - d.time) / d.rest);
const place = (d: Drop, k: number) => ({ x: d.x0 + (d.x1 - d.x0) * k, y: d.y0 + (d.y1 - d.y0) * k - Math.sin(k * Math.PI) * d.arc });

export function drawSpill(v: View, s: Spill) {
  const { g } = v;
  const front = frontOf(s);
  if (front < FRONT_REACH) {
    // dos olas bajas, una para cada lado
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const x = s.x + side * (front - i);
        if (front < i) break;
        const h = Math.max(1, Math.round((1 - front / FRONT_REACH) * 5 * Math.sin(((12 - i) / 12) * Math.PI)));
        dot(g, x - v.camX, s.y - h - v.camY, i < 3 ? PAL.emberHot : i < 7 ? PAL.emberLight : PAL.ember, 1, h);
      }
    }
  }
  for (const d of s.drops) {
    const k = flying(d);
    const left = strength(d);
    if (d.age < d.wait || left <= 0) continue;
    if (k >= 1) {
      if (!d.feeds) dot(g, d.x1 - 1 - v.camX, d.y1 - v.camY, left > 0.5 ? PAL.emberLight : PAL.emberDark, 3, 1);
      continue;
    }
    for (let i = 3; i >= 0; i--) {
      const p = place(d, Math.max(0, k - i * 0.035));
      dot(g, p.x - v.camX - (i ? 0 : 1), p.y - v.camY - (i ? 0 : 1), i ? (i > 1 ? PAL.ember : PAL.emberLight) : PAL.emberHot, i ? 1 : 2, i ? 1 : 2);
    }
  }
}

export function spillLights(s: Spill): Light[] {
  const out: Light[] = [];
  for (const d of s.drops) {
    const left = strength(d);
    if (d.age < d.wait || left <= 0) continue;
    out.push({ ...place(d, flying(d)), r: d.feeds ? 13 : 9 + left * 6, a: 0.7 * left, tint: "ember" });
  }
  const front = frontOf(s);
  if (front < FRONT_REACH) for (const side of [-1, 1]) out.push({ x: s.x + side * front, y: s.y - 3, r: 24, a: 0.8 * (1 - front / FRONT_REACH), tint: "gold" });
  return out;
}
