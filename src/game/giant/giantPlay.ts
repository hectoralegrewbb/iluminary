import type { Sfx } from "@/game/audio";
import type { Chase } from "@/game/chase";
import type { Fx } from "@/game/fx";
import { stepFists, type Fist } from "@/game/giant/fists";
import { stepGiant, type Giant } from "@/game/giant/giant";
import { PAL } from "@/game/palette";

/** Pasos, golpes y caída del gigante, con su temblor y su sonido. Con b10s más lejos, tiembla menos. */

export function playGiant(q: Giant, c: Chase, fists: Fist[], hero: { x: number; y: number; /** El piso que pisa, o null en el aire. */ floor: number | null }, dt: number, fx: Fx, audio: Sfx) {
  for (const e of stepGiant(q, c, hero.floor, dt)) {
    const close = Math.max(0.3, 1 - Math.hypot(e.x - hero.x, e.y - hero.y) / 420);
    if (e.type === "stomp") {
      fx.shake(0.16 * close);
      fx.puff(e.x, e.y, PAL.barkLight, 6, 60, 12);
      audio.stomp(close);
    } else if (e.type === "roar") {
      fx.shake(0.5);
      fx.haptic([60, 40, 90]);
      audio.roar();
    } else if (e.type === "grab") {
      fx.shake(0.3);
      fx.burst(e.x, e.y - 40, PAL.barkLight, 16, 90, 200);
      audio.stomp(1);
    } else {
      fx.shake(0.6);
      fx.haptic([90]);
      audio.blast(true);
    }
  }
  for (const e of stepFists(fists, { x: hero.x, y: hero.y + 7 }, dt)) {
    if (e.type === "aim") {
      audio.creak();
      continue;
    }
    fx.shake(0.4);
    fx.haptic(24);
    fx.puff(e.x, e.y, PAL.ash, 14, 110, 16);
    fx.burst(e.x, e.y - 4, PAL.barkLight, 16, 120, 240);
    audio.stomp(1);
  }
}
