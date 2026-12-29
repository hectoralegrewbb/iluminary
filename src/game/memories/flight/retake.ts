import type { Sfx } from "@/game/audio";
import { fade, span, type G } from "@/game/cutKit";
import { rand } from "@/game/decor/kit";
import { drawTextCentered } from "@/game/font";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";
import { MEMORY_WORDS } from "@/game/memories/texts";
import { PAL } from "@/game/palette";

/** Perder en una memoria es acordarse mal: la imagen se rompe, D33 se corrige y lo cuenta de nuevo desde un poco antes. */

const CUT = 0.6;
const END = 2.1;

export function createRetake(audio: Sfx) {
  let t = -1;
  let undo: (() => void) | null = null;
  return {
    busy: () => t >= 0,
    start(fn: () => void) {
      if (t >= 0) return;
      t = 0;
      undo = fn;
      audio.zap(1);
    },
    /** Devuelve si está pasando: mientras tanto, lo demás se queda quieto. */
    step(dt: number) {
      if (t < 0) return false;
      t += dt;
      if (t > CUT && undo) {
        undo();
        undo = null;
        audio.low();
      }
      if (t > END) t = -1;
      return t >= 0;
    },
    /** Va encima de todo. */
    draw(g: G) {
      if (t < 0) return;
      if (t < CUT) {
        const m = g.getTransform();
        for (let i = 0; i < 9; i++) {
          const y = Math.floor(rand(i + Math.floor(t * 20)) * STAGE_H);
          const h = 3 + Math.floor(rand(i + 4) * 9);
          const dx = Math.round((rand(i * 3 + Math.floor(t * 20)) - 0.5) * 60 * t);
          g.drawImage(g.canvas, m.e, m.f + y, STAGE_W, h, dx, y, STAGE_W, h);
        }
      }
      fade(g, STAGE_W, STAGE_H, t < CUT ? span(t, 0.25, CUT) : 1 - span(t, END - 0.4, END));
      if (t < CUT || t > END - 0.3) return;
      const text = MEMORY_WORDS.retake;
      drawTextCentered(g, text.slice(0, Math.floor((t - CUT) * 26)), STAGE_W / 2, STAGE_H / 2 - 3, PAL.emberHot);
    },
  };
}
export type Retake = ReturnType<typeof createRetake>;
