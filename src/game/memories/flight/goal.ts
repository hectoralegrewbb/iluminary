import type { G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";
import { PAL } from "@/game/palette";

type Point = { x: number; y: number };
/** La flecha que dice a dónde ir: arriba del lugar, o en el borde si quedó afuera de la pantalla. */
export function drawGoal(g: G, p: Point | null, cam: Point, t: number) {
  if (!p) return;
  const hop = Math.round(Math.abs(Math.sin(t * 4)) * 3);
  const [x, y] = [p.x - cam.x, p.y - cam.y - hop];
  if (x > 6 && x < STAGE_W - 6 && y > 6 && y < STAGE_H - 4) {
    for (let i = 0; i < 4; i++) dot(g, x - 3 + i, y + i, PAL.gold, 7 - i * 2, 1);
    return;
  }
  // afuera de la pantalla: una flecha en el borde, para el lado que es
  const [cx, cy] = [STAGE_W / 2, STAGE_H / 2];
  const a = Math.atan2(y - cy, x - cx);
  const k = Math.min((cx - 9) / Math.abs(Math.cos(a) || 0.001), (cy - 9) / Math.abs(Math.sin(a) || 0.001));
  const [ex, ey] = [cx + Math.cos(a) * k, cy + Math.sin(a) * k];
  for (let i = 0; i < 7; i++) for (let j = -i / 2; j <= i / 2; j++) dot(g, ex - Math.cos(a) * i - Math.sin(a) * j, ey - Math.sin(a) * i + Math.cos(a) * j, i ? PAL.gold : PAL.emberHot);
}
