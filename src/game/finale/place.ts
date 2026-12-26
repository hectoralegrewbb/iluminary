import type { Frame } from "@/game/decor/kit";
import { docToDef, type LevelDoc } from "@/game/levelDoc";
import type { LevelDef } from "@/game/levelTypes";
import { createLighting, type Light } from "@/game/lighting";
import type { View } from "@/game/render";
import { drawScene, drawSceneFront, drawSceneGlow, sceneLights } from "@/game/scene";
import { bakeStage, createStage, updateMovers, type Stage } from "@/game/stage";

/**
 * Un lugar del juego afuera del juego: un nivel de verdad, con su piso, su pasto, su vida y su luz, que
 * las escenas del final usan de escenario. Lo que se agrega va entre el fondo y el pasto.
 */

export type Place = { stage: Stage; t: number };

/** No usa la memoria de los niveles: se arma una vez y queda. */
export function openPlace(def: LevelDef): Place {
  const stage = createStage(def, 0, 0, bakeStage(def));
  stage.hero = { x: -999, y: -999 };
  return { stage, t: 0 };
}

const BLANK: Omit<LevelDoc, "map" | "things"> = { version: 2, key: "", name: "", hint: "", mood: "spark", theme: "forest", backdrop: "lid", chapter: 9, dawn: false, chase: 0, chaser: "fire", dash: true, autoLife: true, seed: 53 };
/** Un lugar propio, dibujado como una sala. */
export const placeOf = (room: { rows: string[]; things?: LevelDoc["things"] }, more: Partial<LevelDoc> = {}) => openPlace(docToDef({ ...BLANK, ...more, map: room.rows, things: room.things ?? [] }));

/** Pasa el tiempo y despierta lo que está a menos de `reach` de cada luz. */
export function stepPlace(p: Place, t: number, wakes: { x: number; reach: number }[]) {
  const dt = Math.max(0, Math.min(0.1, t - p.t));
  p.t = t;
  updateMovers(p.stage, dt);
  const near = (x: number) => wakes.some((w) => Math.abs(x - w.x) < w.reach);
  for (const l of p.stage.life) {
    if (!l.awake && near(l.x)) l.awake = true;
    if (l.awake) l.grow = Math.min(1, l.grow + dt * 1.6);
  }
  for (const m of p.stage.nature.meadow) if (near(m.x)) m.grow = Math.min(1, m.grow + dt * 1.2);
}

type Extras = {
  /** Detrás del piso, y adelante de él pero detrás del pasto. */
  behind?: (f: Frame) => void;
  among?: (f: Frame) => void;
  lights: Light[];
  ambient: number;
};

const lighting = createLighting();

export function drawPlace(v: View, p: Place, more: Extras) {
  const { stage } = p;
  const f: Frame = { g: v.g, camX: v.camX, camY: v.camY, w: v.w, h: v.h, t: v.t, hero: stage.hero };
  more.behind?.(f);
  drawScene(v, stage);
  more.among?.(f);
  drawSceneFront(v, stage);
  if (more.ambient < 0.98) {
    lighting.resize(v.w, v.h);
    v.g.drawImage(lighting.render([...sceneLights(stage, v.t, v.camX, v.camY, v.w, v.h), ...more.lights], v.camX, v.camY, more.ambient), 0, 0);
  }
  drawSceneGlow(v, stage);
}
