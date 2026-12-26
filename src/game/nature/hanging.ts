import type { Prop } from "@/game/decor/kit";
import { ROPE, TWIG, stepBend, type Stiff } from "@/game/nature/bend";
import type { NatureEvent } from "@/game/nature/events";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import { touchSide, type Touch } from "@/game/nature/touch";
import { TILE } from "@/game/levelTypes";

/**
 * Decoración que se mueve, y solo si el robot la toca: lo que cuelga de una cuerda se hamaca, y las
 * ramas y los árboles ceden. Lo rígido no se dobla: recibe golpes (knocks.ts).
 */

/** Un tronquito: vuelve despacio y se pasa de largo. */
const SAPLING: Stiff = { hold: 60, damp: 3 };
/** Medio ancho de la copa de un árbol de luz, en píxeles. */
const CROWN = 30;
const COOL = 0.6;
/** Fuerza con que se vence una rama cargada y con que cuelga cuando cede. */
const SAG = 52;
const DROOP = 150;
const SHOVE = 90;
const CORDS: Prop["kind"][] = ["chain", "hanging", "cable"];

export function stepProps(list: Prop[], touch: Touch, hero: { x: number; y: number }, wind: (x: number, y: number) => number, dt: number, ev: NatureEvent[]) {
  for (const p of list) {
    if (Math.abs(p.px - hero.x) > NEAR_X || Math.abs(p.py - hero.y) > NEAR_Y) continue;
    p.cool = Math.max(0, p.cool - dt);
    const len = (p.len ?? 3) * TILE;
    if (CORDS.includes(p.kind)) {
      const f = touchSide(touch, { x0: p.px - 3, x1: p.px + 3, y0: p.py, y1: p.py + len + 6 });
      stepBend(p, f * 0.45 + wind(p.px, p.py + len / 2), dt, ROPE);
      if (Math.abs(f) > SHOVE && p.cool === 0) {
        p.cool = COOL;
        ev.push({ type: "clink", x: p.px, y: Math.max(p.py, Math.min(p.py + len, hero.y)), power: Math.min(1, Math.abs(f) / 300) });
      }
    } else if (p.kind === "branch") {
      const base = p.px - (p.flip ? -1 : 1) * (TILE / 2);
      const tip = base + (p.flip ? -len : len);
      const x = (base + tip) / 2;
      const side = touchSide(touch, { x0: Math.min(base, tip), x1: Math.max(base, tip), y0: p.py - 9, y1: p.py + 3 });
      // pasar de costado también la baja: el robot la empuja con el cuerpo
      const f = side && !p.load ? touch.lift + Math.abs(side) * 0.6 : 0;
      // con b10s encima se va venciendo, y al ceder cuelga
      stepBend(p, p.limp > 0.5 ? DROOP : f + p.load * SAG, dt, TWIG);
      if (Math.abs(f) > SHOVE && p.cool === 0) {
        p.cool = COOL;
        ev.push({ type: "leaves", x, y: p.py, power: Math.min(1, Math.abs(f) / 300) });
      }
    } else if (p.kind === "sapling") {
      const f = touchSide(touch, { x0: p.px - 4, x1: p.px + 4, y0: p.py - len, y1: p.py });
      stepBend(p, f * 0.6, dt, SAPLING);
      if (Math.abs(f) > SHOVE && p.cool === 0) {
        p.cool = COOL;
        ev.push({ type: "leaves", x: p.px + p.bend * len * 0.6, y: p.py - len * 0.8, power: Math.min(1, Math.abs(f) / 300) });
      }
    } else if (p.kind === "glowtree") {
      // la copa y sus frutos; pasar por delante del tronco no la mueve
      const top = p.py - (p.h ?? 10) * TILE;
      stepBend(p, touchSide(touch, { x0: p.px - CROWN, x1: p.px + CROWN, y0: top - 22, y1: top + 28 }) * 0.6, dt, SAPLING);
    }
  }
}
