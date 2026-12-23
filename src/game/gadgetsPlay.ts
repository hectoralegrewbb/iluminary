import type { Sfx } from "@/game/audio";
import type { Fx } from "@/game/fx";
import type { GadgetEvent } from "@/game/gadgets";
import { PAL } from "@/game/palette";

/** Respuesta del juego a los elementos del mapa: luz, partículas, sonido y vibración. */

export function gadgetFeedback(e: GadgetEvent, fx: Fx, audio: Sfx) {
  switch (e.type) {
    case "spring":
      fx.flash(e.x, e.y, 60, 0.5, "ember", 0.8);
      fx.puff(e.x, e.y + 2, PAL.rustLight, 6, 60, 10);
      fx.burst(e.x, e.y, PAL.emberLight, 6, 70, 160);
      fx.shake(0.12);
      fx.haptic(14);
      audio.spring();
      break;
    case "orb":
      fx.flash(e.x, e.y, 80, 0.6, "spark", 0.9);
      fx.burst(e.x, e.y, PAL.sparkLight, 14, 90, 20);
      fx.burst(e.x, e.y, PAL.bone, 4, 40, 0);
      fx.hitstop(0.03);
      fx.haptic(16);
      audio.orb();
      break;
    case "crumbleShake":
      fx.puff(e.x, e.y + 8, PAL.stoneLight, 3, 20, 4);
      fx.haptic(6);
      audio.crumble(false);
      break;
    case "crumbleFall":
      fx.burst(e.x, e.y, PAL.stone, 7, 40, 220);
      fx.puff(e.x, e.y, PAL.ashDark, 4, 30, 6);
      fx.shake(0.06);
      audio.crumble(true);
      break;
    case "crumbleBack":
      fx.puff(e.x, e.y - 4, PAL.stoneLight, 3, 16, 8);
      audio.crumbleBack();
      break;
    case "curtainOpen":
      fx.puff(e.x, e.y, PAL.ashDark, 5, 50, 24);
      fx.burst(e.x, e.y, PAL.emberDark, 2, 30, -20);
      audio.curtain();
      break;
  }
}
