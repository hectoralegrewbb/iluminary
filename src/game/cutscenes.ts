import type { Sfx } from "@/game/audio";
import type { CutId } from "@/game/campaign";
import { CRASH } from "@/game/crash/crash";
import { baked, ease, fade, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { NEON, PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { BACKDROPS } from "@/game/themes/backdrops";
import { bands } from "@/game/themes/kit";

/** Escenas de paso entre etapas. Sin una palabra: lo que se ve alcanza. El final está en finale/. */

/** `freed`: D33 está libre. */
export type CutDraw = (g: G, w: number, h: number, t: number, sprites: SpriteBank, freed: boolean) => void;
export type Cue = { at: number; sound: keyof Sfx };
export type Cut = { /** Segundos hasta que sigue sola. */ length: number; cues: (freed: boolean) => Cue[]; draw: CutDraw };

/** Borde del banco de nubes. */
const cloud = (x: number) => Math.round(Math.sin(x * 0.07) * 5 + Math.sin(x * 0.023 + 2) * 7);

/** Sale de los escombros y la cámara sube hasta la ciudad, que se va encendiendo. */
function drawCity(g: G, w: number, h: number, t: number, sprites: SpriteBank) {
  const tall = h * 2;
  const back = baked("city", w + 60, tall, (c) => {
    bands(c, w + 60, tall, [PAL.hullVoid, "#0b1030", "#1b1746", "#3a2160", "#20122e", PAL.void]);
    c.save();
    // las torres del tema, solo en la mitad de arriba
    c.drawImage(baked("cityFar", w + 60, h, (k) => BACKDROPS.skyline.paint(k, w + 60, h, 4242, "far")), 0, 0);
    c.restore();
    // un banco de nubes separa la ciudad de lo que quedó abajo
    for (let x = 0; x < w + 60; x++) {
      const top = h - 16 + cloud(x);
      for (let y = top; y < h + 46; y++) if (y < h + 14 || (x * 7 + y * 5) % 11 > ((y - h - 14) / 32) * 11) dot(c, x, y, y < top + 2 ? "#6a4590" : "#33205a");
    }
  });
  const up = ease(span(t, 2, 6.5));
  const y = Math.round(-h * (1 - up));
  g.drawImage(back, -Math.round(up * 30), y);
  // se prenden de a tandas: hasta entonces la ciudad es una mancha
  const dark = 1 - span(t, 4.2, 7.5);
  if (dark > 0) {
    for (let x = 0; x < w; x++) {
      const own = Math.max(0, Math.min(1, dark * 1.8 - rand(Math.floor(x / 24) * 24) * 0.8));
      g.globalAlpha = own * 0.78;
      dot(g, x, y, PAL.hullVoid, 1, h - 16 + cloud(x + Math.round(up * 30)));
    }
    g.globalAlpha = 1;
  }
  // borde de escombros y el robot que asoma
  const ground = Math.round(h * 0.74 + up * h);
  for (let x = 0; x < w; x += 2) {
    const hole = Math.max(0, 1 - Math.abs(x - w / 2) / 26);
    const top = ground + Math.round(Math.sin(x * 0.11) * 5 + Math.sin(x * 0.043) * 9) + Math.round(ease(hole) * 14);
    dot(g, x, top, PAL.stoneDark, 2, h * 2);
    dot(g, x, top, PAL.stoneEdge, 2, 1);
  }
  const climb = ease(span(t, 0.6, 1.8));
  const hero = sprites.hero[t < 1.8 ? "jump" : Math.floor(t * 2) % 7 ? "idle" : "blink"];
  const hx = Math.round(w / 2 - hero.w / 2);
  const hy = ground + 14 - Math.round(climb * 12) - hero.h;
  g.drawImage(hero.right, hx, hy);
  // cruza una hilera de máquinas, sin mirarlo
  for (let i = 0; i < 4; i++) {
    const mx = ((t - 5) * 46 - i * 26) % (w + 200);
    if (t > 5) dot(g, mx, h * 0.62 + Math.sin(t * 2 + i) * 3, i % 2 ? NEON.rose[2] : PAL.bone, 3, 2);
  }
  fade(g, w, h, 1 - t);
}

export const CUTSCENES: Record<Exclude<CutId, "sky">, Cut> = {
  city: { length: 10, cues: () => [], draw: drawCity },
  // la caída de la nave tiene lugar propio: crash/
  forest: CRASH,
};
