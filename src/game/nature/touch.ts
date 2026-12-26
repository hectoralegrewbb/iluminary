import { HERO_H, HERO_W, type PhysEvent, type Player } from "@/game/player";

/**
 * El cuerpo del robot, para lo que solo se mueve si lo toca: flores y ramas. A diferencia de las
 * ráfagas (bend.ts), no hay cercanía que valga: o hay contacto o la fuerza es cero.
 */
export type Touch = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Empuje hacia el costado al que va. */
  push: number;
  /** Peso con que cae encima; negativo si sube. */
  lift: number;
};

type Box = Pick<Touch, "x0" | "y0" | "x1" | "y1">;

const RUN_PUSH = 1.9;
const FALL_PUSH = 1.4;
/** Lo que aparta el cuerpo aunque esté quieto. */
const ASIDE = 45;

export function heroTouch(p: Player, events: PhysEvent[]): Touch {
  const impact = events.reduce((n, e) => (e.type === "land" ? Math.max(n, e.impact) : n), 0);
  return { x0: p.x, y0: p.y, x1: p.x + HERO_W, y1: p.y + HERO_H, push: p.vx * RUN_PUSH, lift: impact || (p.grounded ? 0 : p.vy * FALL_PUSH) };
}

export const touches = (t: Touch, b: Box) => t.x0 < b.x1 && t.x1 > b.x0 && t.y0 < b.y1 && t.y1 > b.y0;

/** Fuerza de costado sobre lo que ocupa esa caja: para donde va el robot y hacia afuera de su cuerpo. */
export function touchSide(t: Touch, b: Box): number {
  if (!touches(t, b)) return 0;
  return t.push + (b.x0 + b.x1 < t.x0 + t.x1 ? -ASIDE : ASIDE);
}
