import { TILE } from "@/game/levelTypes";
import type { Prop } from "@/game/decor/kit";
import { FILL_STEPS, streetTree, type Tree } from "@/game/decor/streetTree";

/**
 * Las vainas del árbol mutado beben la luz de b10s, cada una según lo que le llega: se ve pasar la luz
 * de una punta a la otra. Un salto o un estallido las llena de golpe. Cargan rápido, sueltan despacio y
 * nunca vuelven a quedar vacías.
 */

/** Cuánta luz de b10s llega a un punto, de 0 a 1. */
export type Shine = (x: number, y: number) => number;

const FILLS = 5;
const DRAINS = 0.32;
/** Lo que se guardan para siempre, una vez despiertas. */
const KEEPS = 0.3;

export const treeOf = (p: Prop): Tree => streetTree(p.variant === 1, (p.h ?? 7) * TILE, Math.round(p.load * FILL_STEPS), Math.floor(p.seed * 3) % 5);

/** Corrimiento de una vaina desde el pie. Al espejar, la columna del medio queda un píxel antes. */
export const podX = (p: Prop, q: { x: number }) => (p.flip ? -q.x - 1 : q.x);

export function stepPods(p: Prop, shine: Shine, dt: number) {
  if (p.kind !== "tree" || p.variant !== 1) return;
  const { pods } = treeOf(p);
  p.pods ??= pods.map(() => 0);
  pods.forEach((q, i) => {
    const now = p.pods![i];
    const want = Math.max(KEEPS * p.load, shine(p.px + podX(p, q), p.py + q.y));
    p.pods![i] = want > now ? Math.min(want, now + dt * FILLS) : Math.max(want, now - dt * DRAINS);
  });
}
