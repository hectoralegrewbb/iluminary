import type { G } from "@/game/cutKit";
import { createPod, drawPodBack, drawPodFront, emptyPod } from "@/game/awakening/pod";
import { dot, rand } from "@/game/decor/kit";
import { defToDoc, docToDef } from "@/game/levelDoc";
import { LEVELS, TILE } from "@/game/levels";
import type { LevelDef } from "@/game/levelTypes";
import { createLighting, type Light } from "@/game/lighting";
import { drawBackground, type View } from "@/game/render";
import { drawScene, drawSceneFront, sceneLights } from "@/game/scene";
import type { SpriteBank } from "@/game/sprites";
import { createStage, updateMovers } from "@/game/stage";
import { PAL } from "@/game/palette";
import { shaft } from "@/game/themes/backdrops/kit";

/** Un pedazo de un nivel, dibujado con el código del juego, que se despierta cuando le entra el sol. */

export type LitPlace = { draw: (g: G, w: number, h: number, k: number, t: number, sprites: SpriteBank) => void };

const HALF = { w: 34, h: 22 };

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

const lighting = createLighting();

export function createDrawnStage(at: { id: number; x: number; y: number }): LitPlace | null {
  const level = LEVELS.find((l) => l.id === at.id);
  if (!level) return null;
  const part = crop(level, at.x, at.y);
  const stage = createStage(part.def, 0, 0);
  const [cx, cy] = [part.x * TILE, part.y * TILE];
  stage.hero = { x: cx - 900, y: cy };
  // en el primer nivel está la cápsula de donde salió
  const pod = at.id === 1 ? createPod(level.spawn.x * TILE + TILE / 2 - (at.x - part.x) * TILE, (level.spawn.y - (at.y - part.y)) * TILE - 24) : null;
  if (pod) emptyPod(pod);
  let last = 0;
  return {
    draw(g, w, h, k, t, sprites) {
      const dt = Math.max(0, Math.min(0.1, t - last));
      last = t;
      updateMovers(stage, dt);
      const view: View = { g, w, h, camX: Math.round(Math.max(0, Math.min(stage.pxW - w, cx - w / 2))), camY: Math.round(Math.max(0, Math.min(stage.pxH - h, cy - h * 0.6))), t, sprites };
      const sun = Math.max(0, Math.min(1, (k - 0.14) / 0.4));
      const reach = sun * w * 0.7;
      for (const l of stage.life) {
        if (Math.abs(l.x - cx) > reach) continue;
        l.awake = true;
        l.grow = Math.min(1, l.grow + dt * 1.6);
      }
      drawBackground(view, stage);
      drawScene(view, stage);
      if (pod) {
        drawPodBack(view, pod);
        drawPodFront(view, pod);
      }
      drawSceneFront(view, stage);
      const lights: Light[] = sceneLights(stage, t, view.camX, view.camY, w, h);
      if (sun) lights.push({ x: cx, y: cy - 20, r: 30 + reach, a: 0.95 * sun, tint: "gold" });
      lighting.resize(w, h);
      g.drawImage(lighting.render(lights, view.camX, view.camY, 0.3 + sun * 0.62), 0, 0);
      const sx = cx - view.camX;
      // el sol lava los colores: lo que era penumbra pasa a verse
      if (sun) {
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = sun * 0.95;
        g.drawImage(g.canvas, 0, 0);
        g.globalAlpha = sun * 0.5;
        dot(g, 0, 0, "#3a2c12", w, h);
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
      }
      for (let i = 0; i < 4; i++) shaft(g, sx - 50 + i * 34, -4, h, 8, 46, 26, i % 2 ? PAL.sun : PAL.skyWarm, sun * (0.1 + 0.05 * Math.sin(t + i * 2)));
      for (let i = 0; i < 30; i++) {
        const a = (t * (0.05 + rand(i) * 0.06) + rand(i + 4)) % 1;
        if (sun > rand(i + 7)) dot(g, sx - 90 + rand(i + 8) * 190 + Math.sin(t + i) * 6, a * h, i % 3 ? PAL.sun : PAL.gold);
      }
    },
  };
}
