import { dot } from "@/game/decor/kit";
import type { ThingKind } from "@/game/elements";
import { drawHand, type HandPose, type Turn } from "@/game/giant/handArt";
import { PAL } from "@/game/palette";

/** Las marcas del guardián para el editor: en el juego son zonas y golpes, no tienen cuerpo hasta que pasan. */

type Mark = { pose: HandPose; turn?: Turn; dx: number; dy: number };
const MARKS: Partial<Record<ThingKind, Mark>> = {
  fist: { pose: "fist", dx: 0, dy: 0 },
  rise: { pose: "stepA", turn: { quarters: 1, flip: true }, dx: 0, dy: -24 },
  abyss: { pose: "hook", dx: -4, dy: 0 },
};

export const isGiantMark = (kind: ThingKind) => kind in MARKS;

/** `x`, `y`: centro y piso de la casilla. `wide`: ancho de lo que pega el puñetazo. */
export function drawGiantMark(g: CanvasRenderingContext2D, kind: ThingKind, x: number, y: number, wide = 0) {
  const m = MARKS[kind];
  if (!m) return;
  g.globalAlpha = 0.6;
  drawHand(g, m.pose, x + m.dx, y + m.dy, m.turn);
  g.globalAlpha = 1;
  if (!wide) return;
  dot(g, x - wide / 2, y - 1, PAL.rose, wide, 1);
  for (const s of [-1, 1]) dot(g, x + (s * wide) / 2 - (s > 0 ? 2 : 0), y - 5, PAL.rose, 2, 5);
}
