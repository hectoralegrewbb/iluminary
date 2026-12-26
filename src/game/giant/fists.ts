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
/** Desde qué altura cae. */
export const FIST_DROP = 190;
/** Medio ancho de lo que pega: un poco menos que el dibujo. La marca, el polvo y la luz no lastiman. */
const HALF = 15;
/** Un cuadro más que la caída, para que el último tramo también cuente. */
const HURTS_UNTIL = FIST.land + 0.03;
/** Cuánto le falta para llegar al piso, en píxeles. */
export function fistHeight(t: number): number {
  const down = t < FIST.warn ? 0 : t < FIST.land ? ((t - FIST.warn) / (FIST.land - FIST.warn)) ** 2 : t < FIST.lift ? 1 : 1 - (t - FIST.lift) / (FIST.end - FIST.lift);
  return (1 - down) * FIST_DROP;
}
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

/** Solo mientras cae, y solo donde está el puño. Apoyado o subiendo ya no lastima. */
export function touchesFist(list: Fist[], p: { x: number; y: number }, grow = 0): boolean {
  return list.some((f) => {
    if (f.t < FIST.warn || f.t > HURTS_UNTIL) return false;
    const low = f.y - fistHeight(f.t);
    const half = Math.min(HALF, f.w / 2) + grow;
    return p.x + 1 < f.x + half && p.x + HERO_W - 1 > f.x - half && p.y + HERO_H > low - FIST_TALL - grow && p.y + 2 < low + grow;
  });
}
