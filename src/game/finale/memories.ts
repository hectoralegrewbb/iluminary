import { span, zoomed, type G } from "@/game/cutKit";
import { createLitPlace, type LitPlace } from "@/game/finale/litPlace";
import { dot } from "@/game/decor/kit";
import { PIT, pitPlace } from "@/game/finale/grounds";
import { drawPlace, stepPlace } from "@/game/finale/place";
import { coreOf, drawHand, drawReach, wristOf } from "@/game/giant/handArt";
import { drawEye, drawHead } from "@/game/giant/headArt";
import { drawBackground, type View } from "@/game/render";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { sunbeams } from "@/game/finale/sunbeams";

/**
 * La luz baja por donde b10s subió. Son lugares de verdad del juego, recortados de sus niveles: se ven a
 * oscuras y, cuando entra el sol, crece todo lo que estaba dormido.
 */

/** Nivel por id y casilla que queda en el centro. */
const PLACES: { id: number; x: number; y: number }[] = [
  { id: 49, x: 197, y: 23 },
  { id: 28, x: 173, y: 24 },
  { id: 104, x: 163, y: 40 },
  { id: 1, x: 8, y: 14 },
];
/** El primero es el gigante, en el fondo del abismo. */
export const COUNT = PLACES.length + 1;

const ready: (LitPlace | null)[] = [];
/** Arma los lugares antes de que hagan falta, de a uno, para que no se note. */
export function prepareMemory(n: number) {
  if (n >= PLACES.length || ready[n] !== undefined) return;
  ready[n] = createLitPlace(PLACES[n]);
}

/** `k`: por dónde va, de 0 a 1. */
export function drawMemory(g: G, w: number, h: number, n: number, k: number, t: number, sprites: SpriteBank) {
  if (n === 0) {
    // de cerca, si entran la cabeza y la mano
    const z = w >= 360 ? 2 : 1;
    zoomed(g, w, h, z, (c, vw, vh) => drawGuardian(c, vw, vh, k, t, sprites));
  }
  else {
    prepareMemory(n - 1);
    ready[n - 1]?.draw(g, w, h, k, t, sprites);
  }
  const cut = Math.max(1 - k * 7, (k - 0.93) * 14);
  if (cut <= 0) return;
  g.globalAlpha = Math.min(1, cut);
  dot(g, 0, 0, PAL.sun, w, h);
  g.globalAlpha = 1;
}

/** Cayó, pero no está solo: la luz también llega hasta ahí. */
function drawGuardian(g: G, w: number, h: number, k: number, t: number, sprites: SpriteBank) {
  const place = pitPlace();
  const lit = span(k, 0.12, 0.55);
  const eye = span(k, 0.55, 0.75) * 0.9;
  stepPlace(place, t, [{ x: PIT.x, reach: lit * 170 }]);
  const v: View = { g, w, h, camX: Math.round(PIT.x - w / 2), camY: Math.round(PIT.y - h * (h > w ? 0.66 : 0.78)), t, sprites };
  const at = (x: number, up: number) => ({ x: PIT.x + x - v.camX, y: PIT.y - up - v.camY });
  const head = at(-52, 25);
  const palm = at(72, 19);
  const wrist = { x: palm.x + wristOf("open").x, y: palm.y + wristOf("open").y };
  drawBackground(v, place.stage);
  drawPlace(v, place, {
    ambient: 0.16 + lit * 0.84,
    lights: [{ x: PIT.x, y: PIT.y - 40, r: 40 + lit * 180, a: 0.9 * lit, tint: "gold" }],
    among: () => {
      // la otra mano quedó atrás, cerrada
      drawHand(g, "fist", at(-104, 0).x, at(-104, -2).y);
      drawReach(g, { x: head.x + 24, y: head.y + 12 }, wrist, 14);
      drawHead(g, head.x, head.y);
      drawHand(g, "open", palm.x, palm.y);
      // donde estaba el ojo de la mano crece una flor
      const core = coreOf("open");
      const art = sprites.life.flower.awake[k < 0.55 ? 3 : 2];
      const shown = Math.round(art.h * span(k, 0.35, 0.55));
      if (shown) g.drawImage(art.right, 0, 0, art.w, shown, Math.round(palm.x + core.x - 2), Math.round(palm.y + core.y + 2 - shown), art.w, shown);
    },
  });
  // mira la flor
  drawEye(g, head.x, head.y, { x: 0.9, y: 0.4 }, eye, t, k > 0.84 && k < 0.87);
  sunbeams(g, at(0, 0).x, h, lit, t);
}
