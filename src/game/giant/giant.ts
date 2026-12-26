import { RISE_TIME, type Chase } from "@/game/chase";
import type { LevelDef } from "@/game/levelTypes";

/** El estado del gigante que no cambia las reglas: por dónde va su cuerpo, sus pasos y lo que dice. */

export type Giant = {
  /** Centro de la cadera. */
  x: number;
  y: number;
  /** Momento del paso, en vueltas. */
  stride: number;
  /** Cuánto salió de la tierra, 0 a 1. */
  up: number;
  climbing: number;
  /** Último piso donde pisó b10s: por ahí viene. */
  floor: number;
  say: string | null;
};
export type GiantEvent = { type: "stomp" | "roar" | "grab" | "crash"; x: number; y: number };

/** La cadera va atrás del borde que lastima, y arriba del piso que pisa. */
const BEHIND = 72;
export const HIP = 50;
/** Píxeles que avanza en una vuelta de paso. */
const STRIDE = 84;
/** Momentos de la caída: resbala, se agarra, se suelta y toca fondo. */
export const FALL = { grab: 0.5, lets: 4.4, crash: 6 };

const WORDS = {
  first: "VOS TIRASTE MI NAVE.",
  last: "YO TAMBIÉN CUIDABA ALGO.",
};

export const createGiant = (def: LevelDef): Giant | null => (def.chase && def.chaser === "giant" ? { x: -400, y: 0, stride: 0, up: 0, climbing: 0, floor: 0, say: null } : null);

const near = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);

/** `ground`: el piso donde está parado b10s, o null en el aire. */
export function stepGiant(q: Giant, c: Chase, ground: number | null, dt: number): GiantEvent[] {
  const ev: GiantEvent[] = [];
  if (ground !== null) q.floor = ground;
  const { floor } = q;
  if (c.gone) return fall(q, c, ev, dt);
  const jump = Math.abs(c.x - BEHIND - q.x) > 300;
  if (jump) Object.assign(q, { x: c.x - BEHIND, y: floor - HIP, up: 0 });
  if (q.up < 1) {
    const was = q.up;
    // la primera vez se levanta despacio; después de un farol ya viene corriendo
    q.up = Math.min(1, q.up + dt / (c.wait > 1 || was > 0 ? RISE_TIME * 0.7 : 0.4));
    if (!was && c.wait > 1) ev.push({ type: "roar", x: q.x, y: q.y });
  }
  q.say = c.wait > 0 && c.wait < RISE_TIME - 0.7 && q.up > 0.3 ? WORDS.first : null;
  const was = q.stride;
  if (c.y !== null) {
    q.climbing = near(q.climbing, 1, dt * 5);
    q.y = near(q.y, c.y + 92, dt * 6);
    q.x = near(q.x, c.climbs[0] ? c.x + BEHIND + 112 : q.x, dt * 4);
    q.stride += dt * 1.1;
  } else {
    q.climbing = near(q.climbing, 0, dt * 6);
    const go = c.x - BEHIND - q.x;
    q.x += go;
    q.stride += c.wait > 0 ? 0 : Math.max(dt * 0.9, Math.abs(go) / STRIDE);
    q.y = near(q.y, floor - HIP, dt * 4);
  }
  if (Math.floor(was * 2) !== Math.floor(q.stride * 2)) ev.push({ type: "stomp", x: q.x + 20, y: q.y + HIP });
  return ev;
}

function fall(q: Giant, c: Chase, ev: GiantEvent[], dt: number): GiantEvent[] {
  const t = c.gone;
  const at = (k: number) => t >= k && t - dt < k;
  if (t > 90) q.x = -9999;
  if (c.edge === null || t > 90) return ev;
  q.x = near(q.x, c.edge + 18, dt * 5);
  if (at(FALL.grab)) ev.push({ type: "grab", x: c.edge, y: q.y });
  if (at(FALL.crash)) ev.push({ type: "crash", x: c.edge + 30, y: q.y });
  if (t > FALL.lets) q.y += (t - FALL.lets) * 420 * dt;
  else if (t > 0.2) q.y = near(q.y, q.y + 40, t < 0.75 ? dt * 7 : 0);
  q.say = t > 1.3 && t < 3.9 ? WORDS.last : null;
  return ev;
}

/** Cuánto se corre la cámara para que se lo vea venir: mucho al levantarse, y hacia abajo si trepa. */
export function lookBack(q: Giant | null, c: Chase | null): { x: number; y: number } {
  if (!q || !c || c.gone > FALL.crash) return { x: 0, y: 0 };
  if (c.gone) return { x: -60, y: 14 };
  if (c.y !== null) return { x: 0, y: 22 };
  return { x: c.wait > 1 ? -92 : -34, y: -16 };
}

/** Cuánta luz le queda en el ojo. */
export const giantLight = (c: Chase) => (!c.gone ? 1 : Math.max(0, 1 - Math.max(0, c.gone - 2.4) / (FALL.crash - 2.8)));
