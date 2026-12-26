import { HERO_H, HERO_W, type Player } from "@/game/player";

/** La cámara: sigue al robot un poco adelantada y se corre si se queda mirando para arriba o para abajo. */

export type Camera = { x: number; y: number; /** Cuánto está corrida por mirar, de -1 (arriba) a 1 (abajo). */ peek: number; hold: number };

/** Hay que sostener un momento, para que bajar de una viga no mueva la cámara. */
const PEEK_WAIT = 0.4;
const PEEK_SPEED = 5;
/** Cuánto se corre, en parte de la pantalla. */
const PEEK_REACH = 0.4;
/** Lo que se quiere ver por delante, en píxeles. */
const AHEAD = 200;

export const createCamera = (): Camera => ({ x: 0, y: 0, peek: 0, hold: 0 });

/** `dir`: -1 si sostiene arriba, 1 si sostiene abajo. Solo cuenta parado y quieto. */
export function stepPeek(c: Camera, p: Player, dir: number, moving: boolean, dt: number) {
  const still = dir !== 0 && !moving && p.grounded && Math.abs(p.vx) < 8;
  c.hold = still ? c.hold + dt : 0;
  const goal = c.hold > PEEK_WAIT ? dir : 0;
  c.peek += (goal - c.peek) * Math.min(1, dt * PEEK_SPEED * (goal ? 1 : 1.8));
  if (!goal && Math.abs(c.peek) < 0.01) c.peek = 0;
}

export const isPeeking = (c: Camera) => c.hold > PEEK_WAIT;

export function cameraTarget(c: Camera, p: Player, view: { w: number; h: number }, level: { w: number; h: number }, shift = { x: 0, y: 0 }) {
  const lead = Math.min(view.w * 0.28, Math.max(26, AHEAD - view.w / 2));
  const fall = p.vy > 120 ? 30 : 0;
  const x = p.x + HERO_W / 2 + p.facing * lead + p.vx * 0.12 - view.w / 2 + shift.x;
  const y = p.y + HERO_H / 2 + fall + c.peek * view.h * PEEK_REACH - view.h * 0.55 + shift.y;
  const clamp = (v: number, size: number, seen: number) => (size <= seen ? (size - seen) / 2 : Math.max(0, Math.min(size - seen, v)));
  return { x: clamp(x, level.w, view.w), y: clamp(y, level.h, view.h) };
}
