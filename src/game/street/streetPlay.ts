import type { Sfx } from "@/game/audio";
import type { Fx } from "@/game/fx";
import { PAL } from "@/game/palette";
import type { Player } from "@/game/player";
import type { Stage } from "@/game/stage";
import { CROSSING_WARN, stepAwnings } from "@/game/street/street";
import { SOFT } from "@/game/strongLight";

/** Lo que pasa en la avenida mientras se juega, con su luz y su sonido. Devuelve si un toldo lo lanzó. */
export function playStreet(stage: Stage, p: Player, dt: number, fx: Fx, audio: Sfx): boolean {
  let thrown = false;
  for (const e of stepAwnings(stage.street, p, dt)) {
    thrown = true;
    fx.flash(e.x, e.y, 54, 0.45, "ember", SOFT);
    fx.puff(e.x, e.y + 3, PAL.creamDark, 7, 60, 12);
    fx.burst(e.x, e.y, PAL.cream, 5, 60, 150);
    fx.haptic(12);
    audio.awning();
  }
  // avisa solo a quien está parado arriba
  const under = p.rideId?.[0] === "z" ? stage.street.crossings.find((c) => c.id === p.rideId) : undefined;
  if (under && under.left < CROSSING_WARN && Math.floor(under.left / 0.2) !== Math.floor((under.left + dt) / 0.2)) audio.tick();
  return thrown;
}
