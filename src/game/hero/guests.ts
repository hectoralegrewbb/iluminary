import { isOut } from "@/game/nature/butterflies";
import type { Flier } from "@/game/nature/pull";
import type { Stage } from "@/game/stage";

/** Quién se acerca a b10s cuando se queda quieto: una mariposa a la mano, otra a la cabeza, medusas alrededor. */

export type Seat = "hand" | "head";
export type Spot = { x: number; y: number };
export type Guests = {
  hand: Flier | null;
  head: Flier | null;
  /** Las que flotan cerca sin posarse. */
  around: Flier[];
  /** Las que están volviendo a su lugar. */
  leaving: Flier[];
  /** Segundos que lleva posada la de la mano. */
  held: number;
};

/** Quieto este tiempo, se animan a venir. */
const TRUST = 1.3;
const TRUST_HEAD = 3.2;
const TRUST_AROUND = 1.7;
const REACH = 105;
const ARRIVE = 1 / 1.1;
const LEAVE = 1 / 0.7;
/** Lo que aguanta en la mano antes de pasarse a la cabeza, si está libre. */
const CLIMB = 6;

export const noGuests = (): Guests => ({ hand: null, head: null, around: [], leaving: [], held: 0 });
export const isSeated = (f: Flier | null) => !!f?.pull && f.pull.k >= 1;

function nearest(stage: Stage, hero: Spot, taken: (Flier | null)[]): Flier | null {
  let best: Flier | null = null;
  let min = REACH;
  const insects: Flier[] = [...stage.nature.butterflies.filter(isOut), ...stage.life.filter((l) => l.kind === "moth" && l.awake)];
  for (const f of insects) {
    const d = Math.hypot(f.x - hero.x, f.y - hero.y);
    if (d < min && !f.pull && !taken.includes(f)) [best, min] = [f, d];
  }
  return best;
}

/** Suma lo que se acercó hacia su lugar; el destino se mueve suave para poder cambiar de asiento. */
function approach(f: Flier, to: Spot, limit: number, dt: number) {
  const p = (f.pull ??= { ...to, k: 0 });
  const soft = p.k < 0.5 ? 1 : Math.min(1, dt * 6);
  p.x += (to.x - p.x) * soft;
  p.y += (to.y - p.y) * soft;
  p.k = Math.min(limit, p.k + dt * ARRIVE);
}

/** Devuelve en qué asiento se acaba de posar alguien, si pasó en este cuadro. */
export function stepGuests(g: Guests, stage: Stage, hero: Spot, seats: Record<Seat, Spot>, calm: number, dt: number): Seat | null {
  if (calm <= 0) {
    g.leaving.push(...[g.hand, g.head, ...g.around].filter((f): f is Flier => !!f));
    g.hand = g.head = null;
    g.around = [];
    g.held = 0;
  }
  for (const f of g.leaving) if (f.pull && (f.pull.k -= dt * LEAVE) <= 0) f.pull = null;
  g.leaving = g.leaving.filter((f) => f.pull);
  if (calm <= 0) return null;

  if (!g.hand && !g.head && calm > TRUST) g.hand = nearest(stage, hero, []);
  if (g.hand && !g.head && calm > TRUST_HEAD) g.head = nearest(stage, hero, [g.hand]);
  if (g.hand && !g.head && g.held > CLIMB) [g.head, g.hand, g.held] = [g.hand, null, 0];
  if (calm > TRUST_AROUND && !g.around.length) {
    g.around = stage.life.filter((l) => l.kind === "jelly" && l.awake && !l.pull && Math.hypot(l.x - hero.x, l.y - hero.y) < REACH).slice(0, 2);
  }
  g.around.forEach((f, i) => approach(f, { x: hero.x + (i ? -21 : 15), y: hero.y - 20 - i * 5 }, 0.9, dt));
  let landed: Seat | null = null;
  for (const seat of ["hand", "head"] as const) {
    const f = g[seat];
    if (!f) continue;
    const was = isSeated(f);
    approach(f, seats[seat], 1, dt);
    if (!was && isSeated(f)) landed = seat;
  }
  g.held = isSeated(g.hand) ? g.held + dt : 0;
  return landed;
}
