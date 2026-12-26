import type { Chase } from "@/game/chase";
import type { Giant, Hand } from "@/game/giant/giant";
import { HERO_H, HERO_W } from "@/game/player";

/**
 * Cuándo te agarra el guardián: solo si te toca una mano o llegaste hasta la cabeza. Las cajas son más
 * chicas que el dibujo, y nunca pasan del borde de chase.ts: el validador usa ese borde, que es más
 * estricto, así que lo que él puede pasar se puede pasar acá.
 */

type Box = { x0: number; y0: number; x1: number; y1: number };

/** Palma y dedos, sin el pulgar ni la muñeca, desde el punto de apoyo. */
const REACHING: Box = { x0: -44, y0: -12, x1: 2, y1: 12 };
const STANDING: Box = { x0: -18, y0: -36, x1: 12, y1: 0 };
/** Agarrada de una pared: lo que sale hacia el medio. */
const GRIPPING = { out: 36, half: 11 };
/** La cabeza va atrás de las manos: hasta acá se puede retroceder. */
const HEAD_BEHIND = 60;
const HEAD_BELOW = 38;
/** Lo que se perdona de cada lado de b10s. */
const SOFT = 2;

function boxOf(h: Hand): Box {
  if (h.turn.quarters) {
    const left = h.turn.quarters === 1;
    return { x0: left ? 0 : -GRIPPING.out, x1: left ? GRIPPING.out : 0, y0: -GRIPPING.half, y1: GRIPPING.half };
  }
  return h.pose === "open" || h.pose === "shut" ? REACHING : STANDING;
}

export function touchesGiant(q: Giant, c: Chase | null, p: { x: number; y: number }): boolean {
  if (!c || c.gone) return false;
  if (c.y !== null ? p.y + HERO_H > c.y + HEAD_BELOW : p.x + HERO_W < c.x - HEAD_BEHIND) return true;
  return q.hands.some((h) => {
    if (h.busy || h.buried) return false;
    const b = boxOf(h);
    return p.x + SOFT < h.x + b.x1 && p.x + HERO_W - SOFT > h.x + b.x0 && p.y + SOFT < h.y + b.y1 && p.y + HERO_H - SOFT > h.y + b.y0;
  });
}
