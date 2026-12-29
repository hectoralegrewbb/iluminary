import { createPod, drawPodBack, drawPodFront, type Pod } from "@/game/awakening/pod";
import type { G } from "@/game/cutKit";
import { remainArt } from "@/game/decor/remainsArt";
import { SKINS } from "@/game/hero/skins";
import type { View } from "@/game/render";
import { bodyOf } from "@/game/sprites";

/** La cápsula del nivel 1, con lo que tiene adentro. `x` es el centro e `y`, la base. */

export const POD_W = 24;
export const POD_H = 32;
type Look = { power: number; open: number; inside: "none" | "dead" | "ten"; loose?: boolean; shaking?: boolean };

const pod: Pod = createPod(0, 0);
export function drawUnitPod(g: G, x: number, y: number, t: number, look: Look) {
  Object.assign(pod, { x, y, open: look.open, power: look.power, loose: look.loose ?? true, shaking: look.shaking ?? false });
  const v = { g, w: 0, h: 0, camX: 0, camY: 0, t } as unknown as View;
  drawPodBack(v, pod);
  if (look.inside === "ten") {
    const s = bodyOf(SKINS[0]).pose("closed", "stand");
    g.drawImage(s.right, Math.round(x - s.w / 2), Math.round(y - 3 - s.h));
  } else if (look.inside === "dead") {
    const s = remainArt("sitting");
    g.drawImage(s.right, Math.round(x - s.w / 2), Math.round(y - 2 - s.h));
  }
  drawPodFront(v, pod);
}
