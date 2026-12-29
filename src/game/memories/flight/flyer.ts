import { drawFlyer, type FlyerLook } from "@/game/cast/flyerArt";
import type { G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import { freeBody, moveBody, type Body, type Solid } from "@/game/memories/flight/body";
import type { Hand } from "@/game/memories/kit";
import { PAL } from "@/game/palette";

/** D33 en vuelo, con algo colgando o sin nada. */

/** Lo que cuelga: `len` es el largo del cable y `mass`, cuánto le cuesta (0 nada, 1 es otro D33). */
export type Load = Body & { len: number; mass: number; resting: boolean };
export type FlightSpec = { x: number; y: number; solids: Solid[]; /** Hasta dónde puede volar. */ bounds: Solid; push?: number; drag?: number; /** Lo que cae solo: 0 si flota. */ sink?: number };

const GRAVITY = 300;
/** El cable sale de la panza. */
const HOOK = 5;

export const aimOf = (h: Hand) => {
  const x = (h.held("right") ? 1 : 0) - (h.held("left") ? 1 : 0);
  const y = (h.held("down") ? 1 : 0) - (h.held("up") ? 1 : 0);
  const k = x && y ? 0.76 : 1;
  return { x: x * k, y: y * k };
};

/** Lo lleva solo hasta un punto, sin apuro. */
export const steerTo = (b: Body, x: number, y: number) => {
  const pull = (d: number, v: number) => Math.max(-0.5, Math.min(0.5, d / 30 - v / 90));
  return { x: pull(x - b.x, b.vx), y: pull(y - b.y, b.vy) };
};

export function createFlyer(spec: FlightSpec) {
  const { solids, bounds } = spec;
  /** Se puede cambiar en marcha. */
  const tune = { push: spec.push ?? 380, drag: spec.drag ?? 3.6, sink: spec.sink ?? 0 };
  const body: Body = { x: spec.x, y: spec.y, vx: 0, vy: 0, w: 11, h: 9 };
  let load: Load | null = null;
  let taut = 0;
  let bump = 0;

  /** Devuelve con qué fuerza chocó algo, para el ruido. */
  function step(aim: { x: number; y: number }, dt: number): { self: number; load: number; /** Está apoyado. */ floor: boolean } {
    const heavy = 1 + (load ? load.mass : 0);
    body.vx += (aim.x * tune.push * dt) / heavy;
    body.vy += (aim.y * tune.push * dt) / heavy + tune.sink * dt;
    const slow = Math.exp(-tune.drag * dt);
    body.vx *= slow;
    body.vy *= slow;
    const own = moveBody(body, solids, dt, 0.35);
    body.x = Math.max(bounds.x + 8, Math.min(bounds.x + bounds.w - 8, body.x));
    body.y = Math.max(bounds.y + 8, Math.min(bounds.y + bounds.h, body.y));
    if (own.power > 40) bump = 0.35;
    bump = Math.max(0, bump - dt);
    return { self: own.power, load: load ? hang(load, dt) : 0, floor: own.floor };
  }

  /** El péndulo: cae, y el cable no lo deja irse más lejos que su largo. */
  function hang(l: Load, dt: number) {
    l.vy += GRAVITY * dt;
    l.vx *= Math.exp(-0.5 * dt);
    const [hx, hy] = [body.x, body.y + HOOK];
    const hit = moveBody(l, solids, dt, 0.2);
    l.resting = hit.floor;
    if (hit.floor) l.vx *= Math.exp(-9 * dt);
    const dx = l.x - hx;
    const dy = l.y - l.h / 2 - hy;
    const d = Math.hypot(dx, dy) || 1;
    taut = Math.min(1, d / l.len);
    if (d <= l.len) return hit.power;
    const [nx, ny] = [dx / d, dy / d];
    l.x = hx + nx * l.len;
    l.y = hy + ny * l.len + l.h / 2;
    const away = (l.vx - body.vx) * nx + (l.vy - body.vy) * ny;
    if (away > 0) {
      l.vx -= nx * away;
      l.vy -= ny * away;
      // el tirón también lo corre a él, pero nunca lo hunde
      body.vx += nx * away * l.mass * 0.22;
    }
    freeBody(l, solids);
    leash(l);
    return hit.power;
  }

  /** Si la carga quedó enganchada en una cornisa, el que se queda es él: hay que subir para soltarla. */
  function leash(l: Load) {
    const dx = l.x - body.x;
    const dy = l.y - l.h / 2 - body.y - HOOK;
    const d = Math.hypot(dx, dy) || 1;
    if (d <= l.len + 0.5) return;
    const [nx, ny] = [dx / d, dy / d];
    body.x += nx * (d - l.len);
    body.y += ny * (d - l.len);
    const away = body.vx * nx + body.vy * ny;
    if (away >= 0) return;
    body.vx -= nx * away;
    body.vy -= ny * away;
  }

  const attach = (l: Load) => void (load = Object.assign(l, { resting: false }));
  function release() {
    const l = load;
    load = null;
    return l;
  }
  /** Cuánto se inclina lo que lleva, de -1 a 1. */
  const lean = () => (load ? Math.max(-1, Math.min(1, (load.x - body.x) / load.len)) : 0);

  function draw(g: G, t: number, look: Partial<FlyerLook> = {}) {
    if (load) {
      const [x0, y0, x1, y1] = [body.x, body.y + HOOK, load.x, load.y - load.h / 2];
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      const slack = (1 - taut) * 5;
      for (let i = 0; i <= n; i++) dot(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n + Math.sin((i / n) * Math.PI) * slack, i % 3 ? PAL.metal : PAL.metalLight);
    }
    drawFlyer(g, {
      x: body.x, y: body.y + (Math.hypot(body.vx, body.vy) < 12 ? Math.sin(t * 3) * 1.2 : 0),
      lookX: Math.max(-1, Math.min(1, body.vx / 60)), lookY: Math.max(-1, Math.min(1, body.vy / 60 + (load ? 0.3 : 0))),
      eye: bump > 0 ? "closed" : "open", light: 0.9, drag: Math.max(-1.4, Math.min(1.4, body.vx / 60)), rotors: true, ...look,
    }, t);
  }

  return { body, tune, step, attach, release, draw, lean, load: () => load };
}
export type Flyer = ReturnType<typeof createFlyer>;
