import type { G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import { foeSprites } from "@/game/foeArt";
import { PAL } from "@/game/palette";

/** Los robots de la ciudad, los mismos que después cuidan las naves. `x` e `y` son el centro. */
export function drawHunter(g: G, x: number, y: number, t: number, dir: 1 | -1) {
  const art = foeSprites("city");
  const s = Math.floor(t * 20 + x * 0.05) % 2 ? art.droneA : art.droneB;
  g.drawImage(dir > 0 ? s.right : s.left, Math.round(x - s.w / 2), Math.round(y - s.h / 2));
}
/** De a pie: `y` es el piso. */
export function drawTrooper(g: G, x: number, y: number, t: number, dir: 1 | -1, moving = true) {
  const art = foeSprites("city");
  const s = moving && Math.floor(t * 6 + x * 0.03) % 2 ? art.guardB : art.guardA;
  g.drawImage(dir > 0 ? s.right : s.left, Math.round(x - s.w / 2), Math.round(y - s.h));
}
/** Una persona con lo que encontró para defenderse. El fogonazo sale cada tanto. */
export function drawShot(g: G, x: number, y: number, t: number, dir: 1 | -1) {
  dot(g, x + (dir > 0 ? 2 : -7), y, PAL.metalDark, 6, 1);
  if ((t * 1.7 + x * 0.13) % 1 < 0.09) dot(g, x + (dir > 0 ? 8 : -10), y - 1, PAL.emberHot, 3, 3);
}
