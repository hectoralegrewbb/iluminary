import { bar, box, disc, forge, moss } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { HOLE, RUST, SHADE, STEEL } from "@/game/giant/handArt";
import { PAL } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";

/** La cabeza del guardián: la misma caja con pantalla y un ojo que tienen todos, pero enorme y golpeada. */

type G = CanvasRenderingContext2D;
const W = 72;
const H = 58;
/** Centro de la pantalla. */
const AX = 36;
const AY = 30;

let head: Sprite | null = null;
const art = () => (head ??= forge(W, H, (g) => {
  // antenas: una quedó doblada
  bar(g, 18, 12, 18, 4, 1, SHADE);
  bar(g, 18, 4, 11, 1, 1, SHADE);
  bar(g, 53, 12, 53, 3, 1, SHADE);
  // orejas
  box(g, 1, 20, 9, 20, RUST, 0.1);
  box(g, 62, 20, 9, 20, RUST, 0.1);
  for (const x of [3, 64]) for (let i = 0; i < 4; i++) dot(g, x, 24 + i * 4, PAL.void, 5, 1);
  box(g, 8, 14, 56, 34, STEEL, 0.05);
  // ceja
  box(g, 5, 10, 62, 8, STEEL, 0.06);
  dot(g, 9, 15, PAL.metalDark, 54, 1);
  box(g, 14, 21, 44, 19, HOLE, 0);
  dot(g, 14, 21, PAL.metalDark, 44, 1);
  // mandíbula con rejilla
  box(g, 17, 44, 38, 12, SHADE, 0.06);
  for (let i = 0; i < 8; i++) dot(g, 21 + i * 4, 47, PAL.void, 2, 6);
  // golpes de la caída
  for (const [x, y, w] of [[10, 37, 3], [59, 19, 3], [48, 42, 5]]) dot(g, x, y, PAL.void, w, 2);
  for (let i = 0; i < 7; i++) dot(g, 50 + i - (i % 3), 10 + i, PAL.void);
  for (const [x, y] of [[11, 20], [59, 42], [11, 43]]) dot(g, x, y, PAL.metalDark, 2, 2);
  disc(g, 53, 3, 1, RUST);
  moss(g, 20, 11, 20);
  moss(g, 6, 11, 6);
}));

export function drawHead(g: G, x: number, y: number) {
  g.drawImage(art().right, Math.round(x) - AX, Math.round(y) - AY);
}

/** El ojo sigue a quien mira; con poca luz se entrecierra. `blink` lo cierra. */
export function drawEye(g: G, x: number, y: number, look: { x: number; y: number }, light: number, t: number, blink = false) {
  if (light <= 0.04 || (light < 0.35 && Math.sin(t * 27) > light * 3)) return;
  const ex = Math.round(x) - 4 + Math.round(look.x * 14);
  const ey = Math.round(y) - 3 + Math.round(look.y * 4);
  // barrido de pantalla vieja
  dot(g, Math.round(x) - 20, Math.round(y) - 8 + (Math.floor(t * 18) % 16), PAL.roseDark, 40, 1);
  if (blink) return dot(g, ex, ey + 3, PAL.rose, 9, 1);
  const tall = light < 0.6 ? 4 : 7;
  const top = ey + (7 - tall);
  dot(g, ex, top, PAL.rose, 9, tall);
  dot(g, ex + 1, top - 1, PAL.rose, 7, tall + 2);
  dot(g, ex + 2, top + 1, PAL.bone, 3, Math.min(3, tall - 2));
  if (Math.sin(t * 5) > 0) dot(g, Math.round(x) + 16, Math.round(y) - 28, PAL.rose, 3, 2);
}
