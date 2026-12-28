import type { Frame } from "@/game/decor/kit";
import type { G } from "@/game/cutKit";
import { drawPlace, placeOf, stepPlace, type Place } from "@/game/finale/place";
import type { LevelDoc } from "@/game/levelDoc";
import type { Light } from "@/game/lighting";
import { drawBackground, type View } from "@/game/render";
import { sketch, type Pen } from "@/game/sketch";
import type { SpriteBank } from "@/game/sprites";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";

/**
 * El lugar donde pasa una memoria: una sala de verdad, con los suelos, los adornos y la luz de los niveles.
 * Así lo que se recuerda es el mismo mundo que b10s ya recorrió. Lo que se mueve se agrega entre medio.
 */

const TILE = 8;

export type SetSpec = {
  /** Alto en casillas, si no ocupa toda la pantalla. */
  rows?: number;
  look: Partial<LevelDoc>;
  draw: (p: Pen) => void;
};
type Paint = { behind?: (g: G) => void; among: (g: G) => void; lights: Light[]; ambient: number };

export function createSet(spec: SetSpec) {
  const rows = spec.rows ?? Math.ceil(STAGE_H / TILE);
  const room = sketch(STAGE_W / TILE, rows, spec.draw);
  const place: Place = placeOf({ rows: room.rows, things: room.things ?? [] }, { autoLife: false, chapter: 4, ...spec.look });
  const { stage } = place;
  // sin restos de la guerra ni salida: solo lo que se puso a mano
  const mine = new Set((room.things ?? []).map((t) => `${t.kind}:${t.x},${t.y}`));
  stage.props = stage.props.filter((p) => mine.has(`${p.kind}:${p.x},${p.y}`));
  stage.goal = { x: -999, y: -999 };
  for (const l of stage.life) Object.assign(l, { awake: true, grow: 1 });

  function draw(g: G, t: number, sprites: SpriteBank, paint: Paint) {
    const v: View = { g, w: STAGE_W, h: Math.min(STAGE_H, rows * TILE), camX: 0, camY: 0, t, sprites };
    stepPlace(place, t, []);
    drawBackground(v, stage);
    drawPlace(v, place, { ambient: paint.ambient, lights: paint.lights, behind: paint.behind && ((f: Frame) => paint.behind!(f.g)), among: (f) => paint.among(f.g) });
  }
  return { stage, draw };
}
