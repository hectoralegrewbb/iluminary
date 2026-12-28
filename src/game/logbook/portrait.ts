import { PLACE_OF } from "@/game/places/groups";
import { drawCastSpots } from "@/game/cast/castDraw";
import { defaultsOf, specOf, type ThingProps } from "@/game/elements";
import { EMPTY, blankDoc, docToDef } from "@/game/levelDoc";
import { TILE, staticGrid } from "@/game/levelTypes";
import type { Icon } from "@/game/logbook/entries";
import { showNature } from "@/game/nature";
import { PAL } from "@/game/palette";
import { drawScene, drawSceneFront } from "@/game/scene";
import type { SpriteBank } from "@/game/sprites";
import { createStage, updateMovers, type StageArt } from "@/game/stage";
import { bakeTiles } from "@/game/terrain";

/** Retrato de un elemento para su ficha: se arma un nivelcito con él solo y se dibuja con el código del juego. */

export const FACE_W = 24;
export const FACE_H = 20;
const SIZE = 14;
const FLOOR = 10;
const CITY = ["ciudad", "artificial", "capsulas"];

const faces = new Map<string, HTMLCanvasElement>();

const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** El que ya está hecho, o null: así la pantalla puede repartir el trabajo entre cuadros. */
export const madePortrait = (id: string) => faces.get(id) ?? null;

export function portrait(id: string, icon: Icon, sprites: SpriteBank): HTMLCanvasElement {
  const hit = faces.get(id);
  if (hit) return hit;
  const { kind, ...own } = icon;
  const spec = specOf(kind);
  const props: ThingProps = { ...defaultsOf(kind), ...own };
  if (props.amp !== undefined) props.amp = 0;
  if (kind === "tube") Object.assign(props, { w: 2, h: 4 });
  const doc = blankDoc(SIZE, SIZE);
  doc.map = doc.map.map((_, y) => (spec.anchor === "floor" && y >= FLOOR ? "#" : spec.anchor === "hang" && y < 6 ? "#" : EMPTY).repeat(SIZE));
  doc.autoLife = false;
  doc.theme = CITY.includes(spec.group) ? "city" : spec.group === "bosque" ? "forest" : (PLACE_OF[spec.group] ?? "ruins");
  doc.things = [{ kind, x: 7, y: spec.anchor === "floor" ? FLOOR - 1 : spec.anchor === "hang" ? 6 : FLOOR - 2, ...props }];
  const def = docToDef(doc);
  const blank = canvas(1, 1);
  const art: StageArt = { tiles: bakeTiles(def, staticGrid(def)), bgFar: blank, bgNear: blank, mid: null, jets: [] };
  const stage = createStage(def, 0, 0, art);
  for (const l of stage.life) Object.assign(l, { awake: true, grow: 1 });
  showNature(stage.nature, stage.props);
  updateMovers(stage, 0);
  // lo grande se aleja y lo chiquito se acerca, siempre a un tamaño entero
  const tiny = Math.max(...spec.size) <= 1.2;
  const zoom = Math.max(1, Math.ceil((spec.size[1] * TILE + 3) / FACE_H - 0.15), Math.ceil((spec.size[0] * TILE) / FACE_W - 0.15));
  const [w, h] = tiny ? [FACE_W / 2, FACE_H / 2] : [FACE_W * zoom, FACE_H * zoom];
  const big = canvas(w, h);
  const view = { g: big.getContext("2d")!, w, h, camX: Math.round(7.5 * TILE - w / 2), camY: spec.anchor === "hang" ? 5 * TILE + 5 : spec.anchor === "float" ? (FLOOR - 1.5) * TILE - h / 2 : FLOOR * TILE + (tiny ? 1 : 2) - h, t: 0.9, sprites };
  drawScene(view, stage);
  drawCastSpots(view, stage.cast);
  drawSceneFront(view, stage);
  const face = canvas(FACE_W, FACE_H);
  const g = face.getContext("2d")!;
  g.fillStyle = PAL.night;
  g.fillRect(0, 0, FACE_W, FACE_H);
  g.imageSmoothingEnabled = zoom > 1;
  g.drawImage(big, 0, 0, FACE_W, FACE_H);
  faces.set(id, face);
  return face;
}
