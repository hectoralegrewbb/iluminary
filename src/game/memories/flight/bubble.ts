import type { Voice } from "@/game/cast/talk";
import type { G } from "@/game/cutKit";
import { STAGE_H, drawSpeech, type Speech } from "@/game/memories/kit";

type Point = { x: number; y: number };
/** El globo de otro, en la pantalla. Si D33 está donde iría, se corre más arriba para no taparlo. */
export function drawOther(g: G, s: Speech, at: Point, flyer: Point, voice: Voice = "folk") {
  const [dx, dy] = [flyer.x - at.x, flyer.y - at.y];
  const top = dy > -42 && dy < 6 && Math.abs(dx) < 72 && flyer.y > 42 ? flyer.y - 9 : at.y;
  drawSpeech(g, s, at.x, Math.max(24, Math.min(STAGE_H - 8, top)), voice);
}
