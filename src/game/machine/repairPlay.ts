import type { Sfx } from "@/game/audio";
import type { Fx } from "@/game/fx";
import type { Repair, RepairEvent } from "@/game/machine/repair";
import { NEON, PAL } from "@/game/palette";
import { WORDS } from "@/game/texts/words";

/** Lo que se ve, se oye y se avisa al reparar la máquina. */

const COLOR = { part: PAL.emberLight, crystal: NEON.spark[2], key: NEON.life[2] };
const TINT = { part: "gold", crystal: "spark", key: "life" } as const;

export function repairFeedback(r: Repair, e: RepairEvent, fx: Fx, audio: Sfx, say: (text: string) => void) {
  fx.burst(e.x, e.y, COLOR[e.kind], e.type === "whole" ? 40 : 14, e.type === "whole" ? 130 : 60, 20);
  if (e.type === "took") {
    fx.haptic(12);
    audio.collect(1);
    if (r.items.filter((i) => i.state === "carried" || i.state === "in").length === 1) say(WORDS.play.part);
  } else if (e.type === "fits") {
    fx.flash(e.x, e.y, 60, 0.6, TINT[e.kind], 0.6);
    fx.shake(0.1);
    fx.haptic(10);
    audio.hatch();
  } else if (e.type === "whole") {
    fx.flash(e.x, e.y, 190, 1.6, "gold", 0.8);
    fx.shake(0.35);
    fx.haptic([30, 40, 60]);
    audio.gate();
    audio.chapter();
    say(WORDS.play.whole);
  }
}
