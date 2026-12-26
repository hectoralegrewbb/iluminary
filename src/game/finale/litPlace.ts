import { createPod, drawPodBack, drawPodFront, emptyPod } from "@/game/awakening/pod";
import { ease, span, type G } from "@/game/cutKit";
import { drawPlace, openPlace, stepPlace } from "@/game/finale/place";
import { sunbeams } from "@/game/finale/sunbeams";
import { defToDoc, docToDef } from "@/game/levelDoc";
import { LEVELS, TILE } from "@/game/levels";
import type { LevelDef } from "@/game/levelTypes";
import { drawBackground, type View } from "@/game/render";
import type { SpriteBank } from "@/game/sprites";

/** Un pedazo de un nivel, dibujado con el código del juego, que se despierta cuando le entra el sol. */

export type LitPlace = { draw: (g: G, w: number, h: number, k: number, t: number, sprites: SpriteBank) => void };

const HALF = { w: 34, h: 40 };

/** Recorta el nivel alrededor de una casilla: hornearlo entero tardaría. */
function crop(def: LevelDef, x: number, y: number): { def: LevelDef; x: number; y: number } {
  const doc = defToDoc(def, true);
  const x0 = Math.max(0, Math.min(def.w - HALF.w * 2, x - HALF.w));
  const y0 = Math.max(0, Math.min(def.h - HALF.h * 2, y - HALF.h));
  doc.map = doc.map.slice(y0, y0 + HALF.h * 2).map((r) => r.slice(x0, x0 + HALF.w * 2));
  doc.things = doc.things.filter((t) => t.x >= x0 && t.x < x0 + HALF.w * 2 && t.y >= y0 && t.y < y0 + HALF.h * 2 && !["goal", "d33", "start"].includes(t.kind)).map((t) => ({ ...t, x: t.x - x0, y: t.y - y0 }));
  doc.chase = 0;
  return { def: docToDef(doc), x: x - x0, y: y - y0 };
}

export function createLitPlace(at: { id: number; x: number; y: number }): LitPlace | null {
  const level = LEVELS.find((l) => l.id === at.id);
  if (!level) return null;
  const part = crop(level, at.x, at.y);
  const place = openPlace(part.def);
  const { stage } = place;
  const [cx, cy] = [part.x * TILE, part.y * TILE];
  // en el primer nivel está la cápsula de donde salió
  const pod = at.id === 1 ? createPod(level.spawn.x * TILE + TILE / 2 - (at.x - part.x) * TILE, (level.spawn.y - (at.y - part.y)) * TILE - 24) : null;
  if (pod) emptyPod(pod);
  return {
    draw(g, w, h, k, t, sprites) {
      const v: View = { g, w, h, camX: Math.round(Math.max(0, Math.min(stage.pxW - w, cx - w / 2))), camY: Math.round(Math.max(0, Math.min(stage.pxH - h, cy - h * 0.6))), t, sprites };
      const sun = ease(span(k, 0.14, 0.55));
      stepPlace(place, t, [{ x: cx, reach: sun * w * 0.7 }]);
      drawBackground(v, stage);
      drawPlace(v, place, {
        ambient: 0.28 + sun * 0.72,
        lights: [{ x: cx, y: cy - 20, r: 30 + sun * w * 0.6, a: 0.95 * sun, tint: "gold" }],
        among: () => {
          if (!pod) return;
          drawPodBack(v, pod);
          drawPodFront(v, pod);
        },
      });
      // el sol lava los colores: lo que era penumbra pasa a verse
      if (sun) {
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = sun * 0.8;
        g.drawImage(g.canvas, 0, 0);
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
      }
      sunbeams(g, cx - v.camX, h, sun, t);
    },
  };
}
