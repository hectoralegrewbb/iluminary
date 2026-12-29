import type { Sfx } from "@/game/audio";
import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Flyer } from "@/game/memories/flight/flyer";
import { PAL } from "@/game/palette";

/** Lo que se mueve entre los edificios: otros repartidores, la ropa tendida y el aire caliente de los pasajes. */

export type StreetPlan = {
  h: number;
  ground: number;
  /** Carriles de los otros repartidores, para arriba o para abajo. */
  lanes: { x: number; up: boolean }[];
  /** Sogas con ropa: `from` es la pared, `x` donde empieza la ropa. */
  lines: { from: number; x: number; to: number; y: number }[];
  vents: { x: number; w: number; top: number }[];
};
const CLOTH = [PAL.cream, PAL.paint, PAL.spark, PAL.bone, PAL.kiosk];

/** Uno de los otros repartidores, con su caja. */
export function drawCarrier(g: G, cx: number, cy: number, t: number) {
  const [x, y] = [Math.round(cx), Math.round(cy)];
  dot(g, x - 6, y - 4, PAL.void, 13, 8);
  dot(g, x - 5, y - 3, PAL.metal, 11, 6);
  dot(g, x - 5, y - 3, PAL.metalLight, 11, 1);
  dot(g, x - 2, y - 1, PAL.night, 5, 3);
  dot(g, x, y - 1, PAL.gold, 2, 2);
  const wide = [4, 3, 1, 3][Math.floor(t * 24 + x * 0.1) & 3];
  for (const s of [-7, 7]) dot(g, x + s - wide, y - 6, PAL.metalLight, wide * 2 + 1, 1);
  dot(g, x - 4, y + 6, PAL.woodDark, 9, 6);
  dot(g, x - 3, y + 6, PAL.wood, 7, 5);
}

export function createStreet(audio: Sfx, { h, ground, lanes, lines, vents }: StreetPlan) {
  const drones = lanes.flatMap((l, i) => Array.from({ length: Math.ceil(h / 150) }, (_, k) => ({ ...l, y: k * 150 + i * 70, off: 0, cool: 0 })));
  const cloths = lines.flatMap((l, j) => [0, 1, 2, 3].map((k) => ({ x: l.x + 5 + k * 12, y: l.y + 2, h: 10 + rand(k + j * 5) * 7, c: CLOTH[(k + j * 2) % 5], bend: 0, vel: 0, cool: 0 })));
  let t = 0;

  function step(d: Flyer, dt: number) {
    t += dt;
    const load = d.load();
    const bodies = load ? [d.body, load] : [d.body];
    for (const v of vents) for (const b of bodies) if (b.x > v.x && b.x < v.x + v.w && b.y > v.top) b.vy -= (b === d.body ? 95 : 60) * dt;

    for (const q of drones) {
      q.y += (q.up ? -34 : 34) * dt;
      if (q.y < -20) q.y = h - 40;
      if (q.y > h - 40) q.y = -20;
      q.off *= Math.exp(-2 * dt);
      q.cool -= dt;
      for (const b of bodies) {
        const [dx, dy] = [b.x - q.x - q.off, b.y - q.y];
        if (q.cool > 0 || Math.abs(dx) > 7 + b.w / 2 || Math.abs(dy) > 5 + b.h / 2) continue;
        // se corren los dos, como dos personas en una vereda
        q.cool = 0.6;
        q.off -= Math.sign(dx || 1) * 9;
        b.vx += Math.sign(dx || 1) * 90;
        b.vy += Math.sign(dy) * 45;
        audio.chirp();
      }
    }
    for (const c of cloths) {
      c.cool -= dt;
      c.vel += (-c.bend * 38 - c.vel * 2.4) * dt;
      c.bend += c.vel * dt;
      for (const b of bodies) {
        if (Math.abs(b.x - c.x - 4) > 4 + b.w / 2 || b.y + b.h / 2 < c.y || b.y - b.h / 2 > c.y + c.h) continue;
        c.vel += (b.vx * 0.12 + (b.x - c.x - 4) * 0.2) * dt * 8 + b.vy * dt * 0.2;
        const k = Math.exp(-1.6 * dt);
        b.vx *= k;
        b.vy *= k;
        if (c.cool <= 0) audio.flutter();
        c.cool = 0.7;
      }
      c.bend = Math.max(-1.2, Math.min(1.2, c.bend));
    }
  }

  function draw(g: G) {
    for (const v of vents) {
      for (let i = 0; i < 12; i++) {
        const k = (t * (0.22 + rand(i) * 0.16) + rand(i + 9)) % 1;
        g.globalAlpha = 0.32 * (1 - k);
        const s = 3 + Math.floor(k * 7);
        dot(g, v.x + 6 + rand(i + 4) * (v.w - 14) + Math.sin(t + i) * 3, ground - 4 - k * 230, PAL.ash, s, s - 1);
      }
      g.globalAlpha = 1;
      dot(g, v.x, ground - 3, PAL.metalDark, v.w, 4);
      for (let i = 2; i < v.w; i += 4) dot(g, v.x + i, ground - 2, PAL.void, 2, 2);
    }
    for (const l of lines) dot(g, l.from, l.y, PAL.creamDark, l.to - l.from, 1);
    for (const c of cloths) for (let j = 0; j < c.h; j++) {
      const s = Math.round(c.bend * j * 0.7);
      dot(g, c.x + s, c.y + j, j === 0 ? PAL.woodDark : c.c, 8, 1);
      if (j > 0) dot(g, c.x + s + 6, c.y + j, PAL.creamDark, 2, 1);
    }
    for (const q of drones) drawCarrier(g, q.x + q.off, q.y, t);
  }
  const lights = () => drones.map((q) => ({ x: q.x, y: q.y, r: 16, a: 0.5, tint: "gold" as const }));
  return { step, draw, lights };
}
