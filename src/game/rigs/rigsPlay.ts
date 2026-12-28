import type { Sfx } from "@/game/audio";
import type { Fx } from "@/game/fx";
import { PAL } from "@/game/palette";
import type { Player } from "@/game/player";
import { stepChutes } from "@/game/rigs/rigs";
import type { Stage } from "@/game/stage";
import { SOFT } from "@/game/strongLight";

/** El sonido y la luz de los tubos. Devuelve si uno lo escupió. */
export function playRigs(stage: Stage, p: Player, fx: Fx, audio: Sfx): boolean {
  const e = stepChutes(stage.rigs, p);
  if (!e) return false;
  for (const [x, y] of [[e.x, e.y], [e.toX, e.toY]]) {
    fx.flash(x, y, 58, 0.5, "spark", SOFT);
    fx.burst(x, y, PAL.sparkLight, 9, 60, 160);
  }
  fx.haptic(16);
  audio.awning();
  return true;
}
