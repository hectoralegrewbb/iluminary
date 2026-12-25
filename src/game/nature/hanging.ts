import type { Prop } from "@/game/decor/kit";
import { ROPE, TWIG, downForce, hangForce, sideForce, stepBend, type Gust, type Stiff } from "@/game/nature/bend";
import type { NatureEvent } from "@/game/nature/events";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import { TILE } from "@/game/levelTypes";

/** Decoración que se mueve al tocarla: lo que cuelga se hamaca, las ramas ceden y lo apoyado tiembla. */

/** Un tronquito: vuelve despacio y se pasa de largo. */
const SAPLING: Stiff = { hold: 60, damp: 3 };
const COOL = 0.6;
const SHOVE = 90;
const CORDS: Prop["kind"][] = ["chain", "hanging", "cable"];

export function stepProps(list: Prop[], gusts: Gust[], hero: { x: number; y: number }, wind: (x: number, y: number) => number, dt: number, ev: NatureEvent[]) {
  for (const p of list) {
    if (Math.abs(p.px - hero.x) > NEAR_X || Math.abs(p.py - hero.y) > NEAR_Y) continue;
    p.cool = Math.max(0, p.cool - dt);
    const len = (p.len ?? 3) * TILE;
    if (CORDS.includes(p.kind)) {
      const f = hangForce(gusts, p.px, p.py, p.py + len);
      stepBend(p, f * 0.45 + wind(p.px, p.py + len / 2), dt, ROPE);
      if (Math.abs(f) > SHOVE && p.cool === 0) {
        p.cool = COOL;
        ev.push({ type: "clink", x: p.px, y: Math.max(p.py, Math.min(p.py + len, hero.y)), power: Math.min(1, Math.abs(f) / 300) });
      }
    } else if (p.kind === "branch") {
      const x = p.px + (p.flip ? -1 : 1) * len * 0.55;
      const side = sideForce(gusts, x, p.py);
      // pasar de costado también la baja: el robot la empuja con el cuerpo
      const f = downForce(gusts, x, p.py) + Math.abs(side) * 0.6;
      stepBend(p, f, dt, TWIG);
      if (Math.abs(f) > SHOVE && p.cool === 0) {
        p.cool = COOL;
        ev.push({ type: "leaves", x, y: p.py, power: Math.min(1, Math.abs(f) / 300) });
      }
    } else if (p.kind === "sapling") {
      // se lo empuja a la altura del cuerpo, así que de alto también cuenta
      const f = hangForce(gusts, p.px, p.py - len, p.py - 3);
      stepBend(p, f * 0.6 + wind(p.px, p.py - len), dt, SAPLING);
      if (Math.abs(f) > SHOVE && p.cool === 0) {
        p.cool = COOL;
        ev.push({ type: "leaves", x: p.px + p.bend * len * 0.6, y: p.py - len * 0.8, power: Math.min(1, Math.abs(f) / 300) });
      }
    } else stepBend(p, sideForce(gusts, p.px, p.py - 4), dt, TWIG);
  }
}
