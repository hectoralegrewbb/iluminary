import type { Sfx } from "@/game/audio";
import type { Fx } from "@/game/fx";
import type { GadgetEvent } from "@/game/gadgets";
import { PAL } from "@/game/palette";

/** Respuesta del juego a los elementos del mapa: luz, partículas, sonido y vibración. */

/** Solo los destellos fuertes (salto, doble salto, estallido) abren el hollín. Caminar no alcanza. */
export function strongLight(fx: Fx): (x: number, y: number) => number {
  const strong = fx.flashes.filter((f) => f.a >= 0.85);
  return (x, y) => {
    let best = 0;
    for (const f of strong) {
      const k = Math.max(0, f.life / f.max);
      const r = f.r * (0.6 + 0.4 * k);
      const d2 = (x - f.x) ** 2 + (y - f.y) ** 2;
      if (d2 < r * r) best = Math.max(best, f.a * k * (1 - d2 / (r * r)));
    }
    return best;
  };
}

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
