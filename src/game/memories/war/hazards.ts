import type { Sfx } from "@/game/audio";
import { BOOM, drawBoom } from "@/game/crash/wreck";
import { span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import type { Body } from "@/game/memories/flight/body";
import { NEON, PAL } from "@/game/palette";

/** Lo que cae y lo que explota. Todo avisa antes en rosa, y recién después lastima. */

const WARN = { flak: 0.95, beam: 1.05, tracer: 0.6, chunk: 0.6 };
const FLAK_R = 20;
type Flak = { x: number; y: number; age: number };
type Beam = { x: number; w: number; age: number };
type Tracer = { x: number; y: number; dir: 1 | -1; age: number };
type Chunk = { x: number; y: number; vx: number; vy: number; s: number; age: number; seed: number };

export function createHazards(audio: Sfx) {
  const flak: Flak[] = [];
  const beams: Beam[] = [];
  const tracers: Tracer[] = [];
  const chunks: Chunk[] = [];
  let quake = 0;

  const inside = (b: Body, x: number, y: number, r: number) => Math.max(0, Math.abs(b.x - x) - b.w / 2) ** 2 + Math.max(0, Math.abs(b.y - y) - b.h / 2) ** 2 < r * r;

  /** Dice a cuáles de esos cuerpos les pegó algo. `view` es lo que se ve: lo que sale, se borra. */
  function step(bodies: Body[], view: { x: number; y: number; w: number; h: number }, ground: number, dt: number): Body[] {
    const hurt = new Set<Body>();
    quake = Math.max(0, quake - dt * 2.4);
    for (const f of flak) {
      const was = f.age;
      f.age += dt;
      if (was < WARN.flak && f.age >= WARN.flak) {
        audio.blast(Math.abs(f.x - bodies[0].x) < 60);
        quake = 1;
      }
      if (f.age > WARN.flak && f.age < WARN.flak + 0.18) for (const b of bodies) if (inside(b, f.x, f.y, FLAK_R - 3)) hurt.add(b);
    }
    for (const r of beams) {
      const was = r.age;
      r.age += dt;
      if (was < WARN.beam && r.age >= WARN.beam) {
        audio.zap(1);
        quake = 1;
      }
      if (r.age > WARN.beam && r.age < WARN.beam + 0.4) for (const b of bodies) if (Math.abs(b.x - r.x) < r.w / 2 + b.w / 2 - 2) hurt.add(b);
    }
    for (const s of tracers) {
      s.age += dt;
      if (s.age < WARN.tracer) {
        s.x = s.dir > 0 ? view.x - 10 : view.x + view.w + 10;
        continue;
      }
      if (s.age - dt < WARN.tracer) audio.tick();
      s.x += s.dir * 250 * dt;
      for (const b of bodies) if (Math.abs(b.y - s.y) < b.h / 2 + 1 && Math.abs(b.x - s.x) < b.w / 2 + 7) hurt.add(b);
    }
    for (const c of chunks) {
      c.age += dt;
      if (c.age < WARN.chunk) continue;
      c.vy += 190 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      for (const b of bodies) if (inside(b, c.x, c.y, c.s / 2 - 1)) hurt.add(b);
      if (c.y > ground) {
        c.age = 99;
        audio.stomp(0.4);
      }
    }
    const drop = <T>(list: T[], done: (i: T) => boolean) => { for (let i = list.length - 1; i >= 0; i--) if (done(list[i])) list.splice(i, 1); };
    drop(flak, (f) => f.age > WARN.flak + BOOM);
    drop(beams, (r) => r.age > WARN.beam + 0.55);
    drop(tracers, (s) => s.age > WARN.tracer && (s.x < view.x - 40 || s.x > view.x + view.w + 40));
    drop(chunks, (c) => c.age > 90 || c.y > view.y + view.h + 60);
    return [...hurt];
  }

  function draw(g: G, view: { x: number; y: number; w: number; h: number }, t: number) {
    const blink = Math.floor(t * 14) % 2;
    for (const f of flak) {
      if (f.age >= WARN.flak) {
        drawBoom(g, f.x, f.y, f.age - WARN.flak, 0.62);
        continue;
      }
      const k = f.age / WARN.flak;
      const r = FLAK_R + (1 - k) * 12;
      for (let i = 0; i < 20; i++) if ((i + Math.floor(t * 8)) % 3) dot(g, f.x + Math.cos((i / 20) * 6.283) * r, f.y + Math.sin((i / 20) * 6.283) * r, k > 0.6 && blink ? PAL.bone : PAL.rose, 2, 2);
      dot(g, f.x - 1, f.y - 1, blink ? PAL.rose : PAL.roseDark, 3, 3);
    }
    for (const r of beams) {
      const k = r.age / WARN.beam;
      if (k < 1) {
        for (const s of [-1, 1]) for (let y = view.y + ((t * 60) % 8); y < view.y + view.h; y += 8) dot(g, r.x + (s * r.w) / 2, y, k > 0.6 && blink ? PAL.bone : PAL.rose, 1, 4);
        continue;
      }
      const w = r.w * (1 - span(r.age, WARN.beam + 0.3, WARN.beam + 0.55));
      dot(g, r.x - w / 2, view.y - 4, NEON.rose[1], w, view.h + 8);
      dot(g, r.x - w / 3, view.y - 4, PAL.rose, w * 0.66, view.h + 8);
      dot(g, r.x - w / 6, view.y - 4, PAL.bone, w * 0.33, view.h + 8);
    }
    for (const s of tracers) {
      if (s.age < WARN.tracer) {
        const x = s.dir > 0 ? view.x : view.x + view.w - 7;
        if (blink) dot(g, x, s.y - 1, PAL.rose, 7, 3);
        for (let i = 10; i < view.w; i += 14) dot(g, view.x + i, s.y, PAL.roseDark, 3, 1);
        continue;
      }
      dot(g, s.x - 9, s.y - 1, PAL.roseDark, 18, 3);
      dot(g, s.x - 6, s.y - 1, PAL.rose, 13, 2);
      dot(g, s.x - 2, s.y - 1, PAL.bone, 6, 1);
    }
    for (const c of chunks) {
      if (c.age < WARN.chunk) {
        for (let i = 0; i < 5; i++) dot(g, c.x + (rand(i + c.seed) - 0.5) * 12, view.y + rand(i + Math.floor(t * 12)) * 12, PAL.ash, 1, 2);
        if (blink) for (let i = 0; i < 4; i++) dot(g, c.x - 3 + i, view.y + 3 + i, PAL.rose, 7 - i * 2, 1);
        continue;
      }
      const [x, y, s] = [Math.round(c.x - c.s / 2), Math.round(c.y - c.s / 2), c.s];
      dot(g, x - 1, y, PAL.void, s + 2, s);
      dot(g, x, y - 1, PAL.void, s, s + 2);
      dot(g, x, y, PAL.stoneLight, s, s);
      dot(g, x, y, PAL.stoneEdge, s - 2, 1);
      dot(g, x + s * 0.5, y + s * 0.4, PAL.stone, s * 0.5, s * 0.6);
      dot(g, x + 2, y + s - 3, PAL.roseDark, 2, 1);
      for (let i = 1; i < 5; i++) dot(g, c.x + (rand(i + c.seed) - 0.5) * s, y - i * 5, PAL.stone, 1, 3);
    }
  }

  const lights = (): Light[] => [
    ...flak.map((f) => ({ x: f.x, y: f.y, r: f.age > WARN.flak ? 70 * (1 - (f.age - WARN.flak) / BOOM) : 22, a: 0.9, tint: f.age > WARN.flak ? "ember" as const : "rose" as const })),
    ...beams.map((r) => ({ x: r.x, y: 80, r: r.age > WARN.beam ? 110 : 20, a: 0.8, tint: "rose" as const })),
    ...tracers.filter((s) => s.age > WARN.tracer).map((s) => ({ x: s.x, y: s.y, r: 22, a: 0.8, tint: "rose" as const })),
    ...chunks.map((c) => ({ x: c.x, y: c.y, r: 14, a: 0.6, tint: "ember" as const })),
  ];
  return {
    step, draw, lights,
    /** Cuánto tiembla la imagen, en píxeles. */
    quake: (t: number) => Math.round(Math.sin(t * 53) * quake * 2),
    flak: (x: number, y: number) => void flak.push({ x, y, age: 0 }),
    beam: (x: number, w = 18) => void beams.push({ x, w, age: 0 }),
    tracer: (y: number, dir: 1 | -1) => void tracers.push({ x: -999, y, dir, age: 0 }),
    chunk: (x: number, y: number, s = 9) => void chunks.push({ x, y, vx: (rand(x) - 0.5) * 24, vy: 10, s, age: 0, seed: x }),
    clear: () => { flak.length = beams.length = tracers.length = chunks.length = 0; },
  };
}
export type Hazards = ReturnType<typeof createHazards>;
