import { TILE, type GiantDef } from "@/game/levelTypes";
import { HERO_H, HERO_W } from "@/game/player";

/**
 * Los puñetazos del gigante: su brazo se estira por encima y golpea adelante de b10s. Cada uno espera a
 * que se acerque, avisa con polvo y una sombra, cae de golpe y se levanta. Pega una vez por intento.
 */

export type Fist = {
  /** Centro y piso donde pega. */
  x: number;
  y: number;
  w: number;
  /** Con cuánta distancia arranca. */
  lead: number;
  /** Segundos desde que arrancó, o -1 si espera. */
  t: number;
};
export type FistEvent = { type: "aim" | "hit"; x: number; y: number };

/** Avisa, cae, queda apoyado y se va. */
export const FIST = { warn: 0.6, land: 0.7, lift: 1.15, end: 1.7 };
/** Lastima desde un poco antes de tocar el piso hasta que deja de temblar. */
const HURTS = [0.65, 0.92];
export const FIST_TALL = 30;
const REACH_Y = 90;

export const createFists = (defs: GiantDef[] | undefined): Fist[] =>
  (defs ?? []).filter((d) => d.kind === "fist").map((d) => ({ x: d.x * TILE + TILE / 2, y: (d.y + 1) * TILE, w: (d.w ?? 4) * TILE, lead: (d.amp ?? 9) * TILE, t: -1 }));

export function stepFists(list: Fist[], hero: { x: number; y: number }, dt: number): FistEvent[] {
  const ev: FistEvent[] = [];
  for (const f of list) {
    if (f.t < 0) {
      if (hero.x < f.x - f.lead || hero.x > f.x + f.w || Math.abs(hero.y - f.y) > REACH_Y) continue;
      f.t = 0;
      ev.push({ type: "aim", x: f.x, y: f.y });
      continue;
    }
    const was = f.t;
    f.t = Math.min(FIST.end, f.t + dt);
    if (was < FIST.land && f.t >= FIST.land) ev.push({ type: "hit", x: f.x, y: f.y });
  }
  return ev;
}

export function touchesFist(list: Fist[], p: { x: number; y: number }, grow = 0): boolean {
  return list.some((f) => f.t >= HURTS[0] && f.t <= HURTS[1] && p.x + 1 - grow < f.x + f.w / 2 && p.x + HERO_W - 1 + grow > f.x - f.w / 2 && p.y + HERO_H > f.y - FIST_TALL - grow && p.y < f.y);
}
