import type { Prop } from "@/game/decor/kit";
import type { NatureEvent } from "@/game/nature/events";
import type { KindOf } from "@/game/elements";

/**
 * Lo que la energía de b10s despierta para siempre: el jacarandá florece, la farola se prende, el
 * teléfono se entera de que hay alguien. `load` va de 0 a 1.
 */

type Wakes = { x: number; y: number; /** Segundos que tarda. */ takes: number; event?: NatureEvent["type"]; /** Se apaga al alejarse. */ fades?: boolean };
export const BLOOMS: Partial<Record<KindOf<"decor">, Wakes>> = {
  jacaranda: { x: 34, y: 78, takes: 1.8, event: "blossom" },
  lamppost: { x: 26, y: 60, takes: 0.7, event: "glow" },
  phone: { x: 44, y: 40, takes: 0.4, fades: true },
};

export function stepBlooms(list: Prop[], hero: { x: number; y: number }, dt: number, ev: NatureEvent[]) {
  for (const p of list) {
    const b = BLOOMS[p.kind as KindOf<"decor">];
    if (!b) continue;
    const near = Math.abs(p.px - hero.x) < b.x && p.py - hero.y > -8 && p.py - hero.y < b.y;
    if (near && p.load === 0 && b.event) ev.push({ type: b.event, x: p.px, y: p.py - (p.h ?? 5) * 6, power: 1 });
    // una vez que arrancó, sigue sola
    if (near || (p.load > 0 && !b.fades)) p.load = Math.min(1, p.load + dt / b.takes);
    else if (b.fades) p.load = Math.max(0, p.load - dt);
  }
}

/** Ya despierto, como lo muestra el editor. */
export function showBlooms(list: Prop[]) {
  for (const p of list) if (BLOOMS[p.kind as KindOf<"decor">]) p.load = 1;
}
