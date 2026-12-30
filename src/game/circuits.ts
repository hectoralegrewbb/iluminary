import { T_SOLID, TILE, cellAt, type Grid } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { NEON, type Tint } from "@/game/palette";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import type { Frame } from "@/game/decor/kit";
import { hash } from "@/game/themes/kit";

/**
 * Lo que corre por adentro del piso: en la ciudad, circuitos; en el bosque, raíces con luz. Está casi
 * apagado hasta que pisa el robot. Cada paso calienta el tramo y cada salto manda un pulso para los
 * dos lados, que baja por las derivaciones y despierta a las máquinas que toca.
 */

export type TraceStyle = "circuit" | "root";

/** Un tramo de piso, de borde a borde. `heat` guarda el calor cada 2 píxeles, de 0 a 1. */
type Run = { x: number; y: number; n: number; tint: Tint; seed: number; heat: Float32Array; drops: Drop[]; path: Path };
/** Derivación que baja por adentro del bloque. */
type Drop = { at: number; n: number; heat: Float32Array; /** Desvío de cada escalón, y del último. */ bend: Int8Array };
/** Por dónde va la pista: su desvío en cada punto, y dónde tiene contactos. No cambia nunca. */
type Path = { off: Int8Array; knot: Uint8Array };
type Pulse = { run: Run; at: number; dir: 1 | -1; left: number };
export type Circuits = { style: TraceStyle; runs: Run[]; pulses: Pulse[]; standing: boolean; vy: number; next: number };

const STEP = 2;
const PULSE_SPEED = 210;
const PULSE_REACH = 230;
const COOL = 0.85;
const TINTS: Tint[] = ["spark", "life", "gold", "ember", "spark"];
const ROOT_TINTS: Tint[] = ["life", "spark", "life"];

export function createCircuits(grid: Grid, style: TraceStyle | null): Circuits | null {
  if (!style) return null;
  const runs: Run[] = [];
  const solid = (x: number, y: number) => cellAt(grid, x, y) === T_SOLID;
  for (let ty = 1; ty < grid.h; ty++) {
    for (let tx = 1; tx < grid.w - 1; tx++) {
      if (!solid(tx, ty) || solid(tx, ty - 1)) continue;
      let end = tx;
      while (end + 1 < grid.w - 1 && solid(end + 1, ty) && !solid(end + 1, ty - 1)) end++;
      const len = end - tx + 1;
      if (len >= 2) {
        const seed = tx * 13 + ty * 31;
        const list = style === "root" ? ROOT_TINTS : TINTS;
        const drops: Drop[] = [];
        for (let k = tx + 1; k < end; k += 4 + Math.floor(hash(k, ty) * 5)) {
          let deep = 0;
          while (deep < 9 && solid(k, ty + 1 + deep) && solid(k - 1, ty + 1 + deep) && solid(k + 1, ty + 1 + deep)) deep++;
          const n = Math.floor((deep * (0.4 + hash(ty, k) * 0.6) * TILE) / STEP);
          const at = ((k - tx) * TILE) / STEP;
          if (n > 3) drops.push({ at, n, heat: new Float32Array(n), bend: bendOf(style, at, n, seed) });
        }
        const n = (len * TILE) / STEP;
        runs.push({ x: tx * TILE, y: ty * TILE, n, tint: list[Math.floor(hash(seed, 4) * list.length)], seed, heat: new Float32Array(n), drops, path: pathOf(style, seed, n) });
      }
      tx = end;
    }
  }
  return { style, runs, pulses: [], standing: true, vy: 0, next: 0 };
}

const runAt = (c: Circuits, x: number, y: number) => c.runs.find((r) => Math.abs(r.y - y) < 3 && x >= r.x && x < r.x + r.n * STEP);

function send(c: Circuits, run: Run, x: number, reach = PULSE_REACH) {
  const at = (x - run.x) / STEP;
  for (const dir of [1, -1] as const) c.pulses.push({ run, at, dir, left: reach });
  if (c.pulses.length > 24) c.pulses.splice(0, c.pulses.length - 24);
}

/** `touch` avisa por dónde pasa cada pulso, para encender lo que esté apoyado ahí. */
export function stepCircuits(c: Circuits, p: Player, t: number, dt: number, touch: (x: number, y: number) => void) {
  const x = p.x + HERO_W / 2;
  const feet = p.y + HERO_H;
  if (p.grounded) {
    const run = runAt(c, x, feet);
    if (run) {
      const at = Math.round((x - run.x) / STEP);
      for (let k = -3; k <= 3; k++) if (run.heat[at + k] !== undefined) run.heat[at + k] = Math.max(run.heat[at + k], 1 - Math.abs(k) * 0.18);
      if (!c.standing) send(c, run, x, c.vy > 200 ? PULSE_REACH : PULSE_REACH * 0.5);
    }
  } else if (c.standing && p.vy < -60) {
    const run = runAt(c, x, feet + 3) ?? runAt(c, x, feet + 6);
    if (run) send(c, run, x);
  }
  c.standing = p.grounded;
  c.vy = p.vy;
  // cada tanto pasa uno solo, sin que nadie lo mande
  if (t > c.next && c.runs.length) {
    c.next = t + 0.25;
    const near = c.runs.filter((r) => Math.abs(r.y - feet) < 160 && r.x < x + 320 && r.x + r.n * STEP > x - 320);
    const run = near[Math.floor(Math.random() * near.length)];
    const right = Math.random() < 0.5;
    if (run && Math.random() < 0.5) c.pulses.push({ run, at: right ? 0 : run.n - 1, dir: right ? 1 : -1, left: Math.min(PULSE_REACH, run.n * STEP) });
  }
  for (const r of c.runs) {
    if (r.y < feet - 260 || r.y > feet + 260 || r.x > x + 420 || r.x + r.n * STEP < x - 420) continue;
    for (let i = 0; i < r.n; i++) if (r.heat[i] > 0) r.heat[i] = Math.max(0, r.heat[i] - dt * COOL);
    for (const d of r.drops) {
      // la derivación toma el calor de arriba y lo deja caer
      for (let i = d.n - 1; i > 0; i--) d.heat[i] = Math.max(d.heat[i] - dt * COOL, d.heat[i - 1] * 0.93);
      d.heat[0] = Math.max(0, d.heat[0] - dt * COOL * 3, r.heat[d.at] * 0.95);
    }
  }
  for (const q of c.pulses) {
    const go = (PULSE_SPEED * dt) / STEP;
    for (let k = 0; k <= go; k++) {
      const i = Math.round(q.at + q.dir * k);
      if (q.run.heat[i] !== undefined) q.run.heat[i] = Math.max(q.run.heat[i], 0.55 + (q.left / PULSE_REACH) * 0.45);
    }
    q.at += q.dir * go;
    q.left -= PULSE_SPEED * dt;
    touch(q.run.x + q.at * STEP, q.run.y);
  }
  c.pulses = c.pulses.filter((q) => q.left > 0 && q.at >= 0 && q.at < q.run.n);
}

/** Desvío de la pista respecto de una línea recta, en píxeles. */
function wander(style: TraceStyle, seed: number, i: number) {
  if (style === "root") return Math.round(Math.sin(i * 0.23 + seed) * 1.4 + Math.sin(i * 0.09 + seed * 2) * 1.6);
  const block = Math.floor(i / 12);
  const a = hash(block, seed) > 0.5 ? 2 : 0;
  const b = hash(block + 1, seed) > 0.5 ? 2 : 0;
  const k = i % 12;
  return a === b || k < 10 ? a : (a + b) / 2;
}

function pathOf(style: TraceStyle, seed: number, n: number): Path {
  const off = new Int8Array(n);
  const knot = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    off[i] = wander(style, seed, i);
    // contactos de la pista, o yemas de la raíz
    knot[i] = i % 12 === 5 && hash(i, seed) > 0.35 ? 1 : 0;
  }
  return { off, knot };
}

function bendOf(style: TraceStyle, at: number, n: number, seed: number): Int8Array {
  const out = new Int8Array(n + 1);
  let bend = 0;
  for (let i = 0; i <= n; i++) {
    if (style === "circuit" && i < n && i % 9 === 8) bend += hash(i, at + seed) > 0.5 ? 2 : -2;
    out[i] = style === "root" ? Math.round(Math.sin(i * 0.3 + at) * 2.4) : bend;
  }
  return out;
}

export function drawCircuits(f: Frame, c: Circuits | null) {
  if (!c) return;
  const { g } = f;
  const put = (x: number, y: number, color: string, w: number, h: number) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  for (const r of c.runs) {
    const y = Math.round(r.y - f.camY) + (c.style === "root" ? 6 : 4);
    if (y < -90 || y > f.h + 8) continue;
    const x0 = Math.round(r.x - f.camX);
    if (x0 > f.w || x0 + r.n * STEP < 0) continue;
    const ramp = NEON[r.tint];
    const tone = (h: number) => (h > 0.86 ? ramp[3] : h > 0.5 ? ramp[2] : h > 0.12 ? ramp[1] : ramp[0]);
    const from = Math.max(1, Math.floor(-x0 / STEP));
    const to = Math.min(r.n - 1, Math.ceil((f.w - x0) / STEP));
    const { off, knot } = r.path;
    // lo seguido del mismo tono y a la misma altura va en un solo trazo
    for (let i = from; i < to; ) {
      const color = tone(r.heat[i]);
      let end = i + 1;
      while (end < to && !knot[end - 1] && off[end] === off[i] && tone(r.heat[end]) === color) end++;
      put(x0 + i * STEP, y + off[i], color, (end - i) * STEP, 1);
      if (knot[end - 1]) put(x0 + (end - 1) * STEP - 1, y - 1 + off[end - 1], tone(r.heat[end - 1] * 0.9), 3, 3);
      i = end;
    }
    for (const d of r.drops) {
      const dx = x0 + d.at * STEP;
      if (dx < -8 || dx > f.w + 8) continue;
      for (let i = 0; i < d.n; ) {
        const color = tone(d.heat[i]);
        let end = i + 1;
        while (end < d.n && d.bend[end] === d.bend[i] && tone(d.heat[end]) === color) end++;
        put(dx + d.bend[i], y + 1 + i * STEP, color, 1, (end - i) * STEP);
        i = end;
      }
      put(dx + d.bend[d.n] - 1, y + 1 + d.n * STEP, tone(d.heat[d.n - 1]), 3, 3);
    }
  }
}

export function circuitLights(c: Circuits | null): Light[] {
  return c ? c.pulses.slice(-10).map((q) => ({ x: q.run.x + q.at * STEP, y: q.run.y + 3, r: 20, a: 0.5, tint: q.run.tint })) : [];
}
