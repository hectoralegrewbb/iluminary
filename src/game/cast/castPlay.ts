import type { Sfx } from "@/game/audio";
import type { CastEvent } from "@/game/cast/cast";
import type { Fx } from "@/game/fx";
import { SOFT } from "@/game/strongLight";
import { PAL } from "@/game/palette";

/** Sonido y partículas de los personajes. */
export function castFeedback(e: CastEvent, fx: Fx, audio: Sfx) {
  switch (e.type) {
    case "blip":
      audio.babble(e.voice);
      break;
    case "say":
      break;
    case "read":
      fx.burst(e.x, e.y, PAL.gold, 6, 34, 10);
      audio.collect(0);
      break;
    case "fill":
      fx.burst(e.x, e.y, PAL.emberLight, 2, 40, 0);
      audio.portal();
      fx.haptic(5);
      break;
    case "freed":
      fx.flash(e.x, e.y, 110, 0.9, "gold", SOFT);
      fx.burst(e.x, e.y, PAL.gold, 22, 110, 60);
      fx.shake(0.2);
      fx.haptic([12, 20, 30]);
      audio.glass();
      audio.check();
      break;
    case "lost":
      fx.shake(0.35);
      audio.blast(true);
      audio.chirp("sad");
      break;
    case "lend":
      fx.burst(e.x, e.y, PAL.sparkLight, 10, 60, 20);
      audio.crystal();
      fx.haptic(8);
      break;
    case "answer":
      fx.burst(e.x, e.y, PAL.sparkLight, 5, 34, 0);
      audio.chirp("happy");
      break;
    case "leave":
      fx.puff(e.x, e.y, PAL.sparkLight, 5, 26, 8);
      audio.flutter();
      break;
  }
}
