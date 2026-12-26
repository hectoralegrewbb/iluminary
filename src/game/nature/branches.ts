import type { Prop } from "@/game/decor/kit";
import { branchTop } from "@/game/decor/wild";
import { TILE } from "@/game/levelTypes";
import type { NatureEvent } from "@/game/nature/events";
import { HERO_W, type Platform, type Player } from "@/game/player";

/**
 * Ramas que se pueden pisar. Aguantan un momento: se van venciendo, sueltan hojas y al final ceden.
 * Después de un rato vuelven a su lugar. De abajo se atraviesan, como las vigas.
 */

/** Segundos que aguanta el peso de b10s. */
export const HOLDS = 0.95;
/** Lo que tarda en recuperarse. */
const LIMP = 2.6;
/** Desde qué parte del aguante avisa que se va. */
const WARNS = 0.45;
/** La rama se arquea: se pisa en lo más alto. */
export const BRANCH_RISE = 7;

export const isBranch = (p: Prop) => p.kind === "branch";
const idOf = (i: number) => `rama${i}`;

/** De dónde a dónde se pisa, en píxeles. La punta es muy finita. */
export function branchSpan(p: { px: number; flip?: boolean; len?: number }): { x: number; w: number } {
  const s = p.flip ? -1 : 1;
  const base = p.px - (s * TILE) / 2;
  const w = (p.len ?? 3) * TILE - 2;
  return { x: s > 0 ? base : base - w, w };
}

export function branchPlatforms(props: Prop[]): Platform[] {
  const out: Platform[] = [];
  props.forEach((p, i) => {
    if (isBranch(p) && p.limp <= 0) out.push({ id: idOf(i), ...branchSpan(p), y: p.py - BRANCH_RISE, h: 4, dx: 0, dy: 0 });
  });
  return out;
}

/** Devuelve cuánto baja el dibujo de b10s para que pise la rama y no el aire. */
export function stepBranches(props: Prop[], hero: Player, dt: number, ev: NatureEvent[]): number {
  let sink = 0;
  props.forEach((p, i) => {
    if (!isBranch(p)) return;
    p.limp = Math.max(0, p.limp - dt);
    if (hero.rideId !== idOf(i) || !hero.grounded || p.limp > 0) {
      p.load = Math.max(0, p.load - dt * 1.5);
      return;
    }
    const x = hero.x + HERO_W / 2;
    const before = p.load;
    p.load += dt / HOLDS;
    if (before < WARNS && p.load >= WARNS) ev.push({ type: "leaves", x, y: p.py - 4, power: 0.5 });
    if (p.load >= 1) {
      p.load = 0;
      p.limp = LIMP;
      ev.push({ type: "yield", x, y: p.py - 4, power: 1 });
      return;
    }
    const span = branchSpan(p);
    const along = p.flip ? span.x + span.w + 2 - x : x - span.x;
    sink = Math.max(0, Math.round(branchTop(p, Math.max(0, Math.min((p.len ?? 3) * TILE, along))) + BRANCH_RISE));
  });
  return sink;
}
