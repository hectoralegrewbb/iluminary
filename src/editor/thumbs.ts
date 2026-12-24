import { MINI, type Item } from "@/editor/catalog";
import type { Clip } from "@/editor/ops";
import { EMPTY, blankDoc, docToDef, type LevelDoc, type Thing } from "@/game/levelDoc";
import { TILE } from "@/game/levelTypes";
import { PAL } from "@/game/palette";
import type { View } from "@/game/render";
import { drawScene, drawSceneGlow } from "@/game/scene";
import { buildSprites } from "@/game/sprites";
import { createStage, updateMovers } from "@/game/stage";

/** Miniaturas: cada elemento se dibuja con el mismo código del juego. */

const W = 44;
const H = 28;
const sprites = buildSprites();
const HANGING = ["vine", "chain", "hanging", "drip"];
const FLOATING = ["orb", "firefly", "drone", "moth", "mover", "glow"];

function sample(item: Item): LevelDoc {
  const doc = blankDoc(14, 12);
  const floor = item.type === "tile" && ["#", "=", "L", "C"].includes(item.ch) ? 99 : 8;
  doc.map = doc.map.map((_, y) => (y >= floor ? "#" : EMPTY).repeat(14));
  doc.autoLife = false;
  doc.things = [];
  if (item.type === "tile") {
    const solo = floor === 99;
    const rows = item.ch === "^" ? [7] : solo && item.ch !== "#" ? [6] : [5, 6, 7];
    for (const y of rows) doc.map[y] = EMPTY.repeat(4) + item.ch.repeat(6) + EMPTY.repeat(4);
    return doc;
  }
  const thing: Thing = { kind: item.kind, x: 7, y: 7, ...item.defaults };
  if (HANGING.includes(item.kind)) {
    doc.map = doc.map.map((_, y) => (y <= 5 ? "#" : EMPTY).repeat(14));
    Object.assign(thing, { y: 6, len: item.kind === "vine" ? 1 : 2 });
  } else if (FLOATING.includes(item.kind)) {
    doc.map = doc.map.map(() => EMPTY.repeat(14));
    thing.y = 6;
    if (item.kind === "mover") Object.assign(thing, { x: 5, amp: 0 });
    if (item.kind === "drone") thing.amp = 0;
  } else if (item.kind === "embers" || item.kind === "ash") Object.assign(thing, { x: 4, w: 6, h: 4 });
  if (item.kind === "guard") thing.amp = 0;
  doc.things = [thing];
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
  for (const k of stage.crystals) k.energy = 1;
  for (const k of stage.checkpoints) k.on = true;
  updateMovers(stage, 0);
  const hang = item.type === "thing" && HANGING.includes(item.kind);
  // las cosas altas (semáforo, antena) se ven enteras: la vista termina apenas bajo el piso
  const view: View = { g, w: W, h: H, camX: Math.round(7.5 * TILE - W / 2 - (item.type === "tile" ? 4 : 0)), camY: hang ? 5 * TILE + 4 : 8 * TILE + 2 - H, t: 0.35, sprites };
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
  return c;
}

/** Plano en miniatura de un nivel o de una sala. */
export function miniMap(part: Pick<Clip, "map" | "things">, scale = 2): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = part.map[0].length * scale;
  c.height = part.map.length * scale;
  const g = c.getContext("2d")!;
  part.map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!MINI[ch]) return;
    g.fillStyle = MINI[ch];
    g.fillRect(x * scale, y * scale, scale, scale);
  }));
  for (const t of part.things) {
    g.fillStyle = t.kind === "start" ? PAL.ember : t.kind === "goal" ? PAL.sparkLight : t.kind === "lamp" ? PAL.gold : t.kind === "drone" || t.kind === "guard" ? PAL.rose : PAL.leaf;
    g.fillRect(t.x * scale, t.y * scale, (t.kind === "mover" ? (t.w ?? 4) : 1) * scale, scale);
  }
  return c;
}

