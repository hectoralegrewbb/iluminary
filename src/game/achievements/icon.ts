import type { Achievement } from "@/game/achievements/list";
import { dot } from "@/game/decor/kit";
import { SKINS } from "@/game/hero/skins";
import { drawDisc } from "@/game/logbook/discs";
import { FACE_H, FACE_W, madePortrait, portrait } from "@/game/logbook/portrait";
import { drawTape } from "@/game/logbook/tapes";
import { PAL } from "@/game/palette";
import { bodyOf, type SpriteBank } from "@/game/sprites";

/** El dibujo de cada logro, en la medida de los retratos de la bitácora y con el arte del juego. */

type G = CanvasRenderingContext2D;

export const iconMade = (a: Achievement) => typeof a.icon === "string" || !!madePortrait(`logro:${a.id}`);

export function drawIcon(g: G, a: Achievement, x: number, y: number, sprites: SpriteBank) {
  dot(g, x, y, PAL.night, FACE_W, FACE_H);
  const [cx, cy] = [x + FACE_W / 2, y + FACE_H / 2];
  switch (a.icon) {
    case "disc":
      return drawDisc(g, cx, cy, true);
    case "tape":
      return drawTape(g, cx, cy, 0, 0);
    case "robot": {
      const s = bodyOf(SKINS[SKINS.length - 1]).pose("happy");
      return void g.drawImage(s.right, Math.round(cx - s.w / 2) + 1, y + FACE_H - 2 - s.h);
    }
    case "firefly": {
      // una, o todas
      const spots = a.id === "LUCES_50" ? [[0, 0]] : [[-6, -3], [5, -5], [0, 1], [-5, 5], [6, 4]];
      for (const [ox, oy] of spots) {
        for (const [k, c] of [[4, PAL.fireflyDark], [2, PAL.leaf]] as const) {
          dot(g, cx + ox - k, cy + oy, c, k * 2 + 2, 2);
          dot(g, cx + ox, cy + oy - k, c, 2, k * 2 + 2);
        }
        dot(g, cx + ox, cy + oy, PAL.firefly, 2, 2);
      }
      return;
    }
    default:
      g.drawImage(portrait(`logro:${a.id}`, a.icon, sprites), x, y);
  }
}
