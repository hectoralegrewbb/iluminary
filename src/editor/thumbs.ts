import { PLACE_OF } from "@/game/places/groups";
import type { Item } from "@/editor/catalog";
import { drawCastSpots } from "@/game/cast/castDraw";
import type { Clip } from "@/editor/ops";
import { defaultsOf, specOf, type ThingProps } from "@/game/elements";
import { EMPTY, blankDoc, docToDef, type LevelDoc } from "@/game/levelDoc";
import { drawGiantMark, isGiantMark } from "@/game/giant/giantMarks";
import { TILE } from "@/game/levelTypes";
import { PAL } from "@/game/palette";
import { TILES } from "@/game/tiles";
import type { View } from "@/game/render";
import { showNature } from "@/game/nature";
import { drawScene, drawSceneFront, drawSceneGlow } from "@/game/scene";
import { buildSprites } from "@/game/sprites";
import { createStage, updateMovers } from "@/game/stage";

/** Miniaturas: cada elemento se dibuja con el mismo código del juego. */

const W = 44;
const H = 28;
const FLOOR = 10;
const sprites = buildSprites();

/** Un nivelcito con el elemento en el medio, apoyado, colgado o suelto según su ficha. */
function sample(item: Item): LevelDoc {
  const doc = blankDoc(14, 14);
  const solo = item.type === "tile" && !!TILES[item.ch].solid;
  const anchor = item.type === "thing" ? specOf(item.kind).anchor : solo ? "float" : "floor";
  doc.map = doc.map.map((_, y) => (anchor === "floor" && y >= FLOOR ? "#" : anchor === "hang" && y < 6 ? "#" : EMPTY).repeat(14));
  doc.autoLife = false;
  doc.theme = item.group === "ciudad" || item.group === "artificial" || item.group === "capsulas" ? "city" : item.group === "bosque" ? "forest" : (PLACE_OF[item.group] ?? "ruins");
  doc.things = [];
  if (item.type === "tile") {
    const rows = item.ch === "^" ? [FLOOR - 1] : solo && item.ch !== "#" ? [FLOOR - 2] : [FLOOR - 3, FLOOR - 2, FLOOR - 1];
    for (const y of rows) doc.map[y] = EMPTY.repeat(4) + item.ch.repeat(6) + EMPTY.repeat(4);
    return doc;
  }
  // quieto y chico, para que entre en la miniatura
  const props: ThingProps = { ...defaultsOf(item.kind) };
  if (props.amp !== undefined) props.amp = 0;
  if (props.len !== undefined) props.len = Math.min(2, props.len);
  if (item.kind === "tube") Object.assign(props, { h: 4, w: 2, mode: "lit", inside: "curled" });
  if (item.kind === "gate") props.h = 3;
  if (item.kind === "laser") props.off = 0;
  if (item.kind === "campfire") props.blink = true;
  if (specOf(item.kind).role === "effect" && props.w) Object.assign(props, { w: 6, h: 3 });
  const x = anchor === "area" || (props.w && specOf(item.kind).role === "effect") ? 5 : 7;
  doc.things = [{ kind: item.kind, x, y: anchor === "floor" ? FLOOR - 1 : anchor === "hang" ? 6 : FLOOR - 2, ...props }];
  if (item.kind === "water") Object.assign(doc.things[0], { x: 4, w: 6, h: 2 });
  if (item.kind === "raft") doc.things = [{ kind: "water", x: 2, y: FLOOR - 1, w: 10, h: 2 }, { kind: "raft", x: 5, y: FLOOR - 3, w: 4 }];
  if (item.kind === "fish") doc.things.unshift({ kind: "water", x: 2, y: FLOOR - 1, w: 10, h: 2.5 });
  return doc;
}

export function thumb(item: Item): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const doc = sample(item);
  const def = docToDef(doc);
  const stage = createStage(def, 0, 0);
  for (const l of stage.life) Object.assign(l, { awake: true, grow: 1 });
  showNature(stage.nature, stage.props);
  for (const k of stage.crystals) k.energy = 1;
  for (const k of stage.checkpoints) k.on = true;
  updateMovers(stage, 0);
  const spec = item.type === "thing" ? specOf(item.kind) : null;
  // lo más alto que la miniatura se dibuja en grande y se achica
  const tall = spec ? Math.max(1, Math.ceil((spec.size[1] * TILE + 4) / H), Math.ceil((spec.size[0] * TILE) / W), isGiantMark(item.type === "thing" ? item.kind : "start") ? 2 : 1) : 1;
  const zoom = item.type === "thing" && item.kind === "tube" ? 1 : tall;
  const vw = W * zoom;
  const vh = H * zoom;
  const big = document.createElement("canvas");
  big.width = vw;
  big.height = vh;
  const view: View = { g: big.getContext("2d")!, w: vw, h: vh, camX: Math.round(7.5 * TILE - vw / 2 - (item.type === "tile" ? 4 : 0)), camY: spec?.anchor === "hang" ? 5 * TILE + 4 : FLOOR * TILE + 2 * zoom - vh, t: 0.35, sprites };
  g.fillStyle = PAL.night;
  g.fillRect(0, 0, W, H);
  if (item.type === "thing" && item.kind === "start") {
    const robot = sprites.hero.idle;
    g.fillStyle = PAL.stoneEdge;
    g.fillRect(0, H - 2, W, 2);
    g.drawImage(robot.right, (W - robot.w) / 2, H - 2 - robot.h);
    return c;
  }
  drawScene(view, stage);
  drawCastSpots(view, stage.cast);
  drawSceneFront(view, stage);
  if (item.type === "thing") drawGiantMark(view.g, item.kind, 7.5 * TILE - view.camX, FLOOR * TILE - view.camY);
  if (item.type === "thing" && item.kind === "glow") {
    const r = g.createRadialGradient(W / 2, H / 2, 1, W / 2, H / 2, 13);
    r.addColorStop(0, PAL.emberHot);
    r.addColorStop(0.3, PAL.gold);
    r.addColorStop(1, PAL.night);
    g.fillStyle = r;
    g.fillRect(0, 0, W, H);
  }
  // varias pasadas para que los efectos se noten en una imagen quieta
  for (const t of [0.35, 0.9, 1.4, 2.1, 2.8]) drawSceneGlow({ ...view, t }, stage);
  g.imageSmoothingEnabled = zoom > 1;
  g.drawImage(big, 0, 0, W, H);
  return c;
}

/** Plano en miniatura de un nivel o de una sala. */
export function miniMap(part: Pick<Clip, "map" | "things">, scale = 2): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = part.map[0].length * scale;
  c.height = part.map.length * scale;
  const g = c.getContext("2d")!;
  part.map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!TILES[ch]) return;
    g.fillStyle = TILES[ch].mini;
    g.fillRect(x * scale, y * scale, scale, scale);
  }));
  for (const t of part.things) {
    g.fillStyle = t.kind === "start" ? PAL.ember : t.kind === "goal" ? PAL.sparkLight : t.kind === "lamp" ? PAL.gold : specOf(t.kind).role === "foe" ? PAL.rose : PAL.leaf;
    g.fillRect(t.x * scale, t.y * scale, (t.kind === "mover" ? (t.w ?? 4) : 1) * scale, scale);
  }
  return c;
}

