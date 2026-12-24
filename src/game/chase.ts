/** Derrumbe que avanza desde la izquierda. Nunca queda muy lejos: si el robot corre mucho, lo sigue. */

const HEAD_START = 120;
const MAX_GAP = 190;
/** Espera antes de arrancar, para que cada intento empiece con aire. */
const DELAY = 0.8;

export type Chase = { speed: number; x: number; wait: number };

export function startChase(speed: number | undefined, heroX: number): Chase | null {
  return speed ? { speed, x: heroX - HEAD_START, wait: DELAY } : null;
}

export function stepChase(c: Chase, heroX: number, dt: number) {
  if (c.wait > 0) c.wait -= dt;
  else c.x += c.speed * dt;
  c.x = Math.max(c.x, heroX - MAX_GAP);
}

export const caught = (c: Chase | null, heroX: number) => c !== null && heroX + 4 < c.x;
