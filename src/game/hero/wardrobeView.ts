import { drawText, drawTextCentered, textWidth, wrapText, LINE_H } from "@/game/font";
import { drawTeetering } from "@/game/hero/heroDraw";
import { SKINS } from "@/game/hero/skins";
import type { Eye, Stance } from "@/game/hero/suit";
import type { Status } from "@/game/hero/wardrobe";
import { keptCanvas } from "@/game/keptCanvas";
import { PAL } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";
import { bodyOf } from "@/game/sprites";
import { drawPanel, type Hit } from "@/game/ui";
import { WORDS } from "@/game/texts/words";

/** Pantalla del vestuario: las apariencias en una grilla y la elegida, en grande y haciendo lo suyo. */

type G = CanvasRenderingContext2D;

const CELL = 27;
export const COLS = 4;
const SHOW_W = 52;
/** El último lugar de la lista es "Volver". */
export const BACK = SKINS.length;

const px = (g: G, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

/** Mueve la selección por la grilla; debajo de la última fila está "Volver". */
export function moveInGrid(sel: number, dx: number, dy: number): number {
  if (sel === BACK) return dy < 0 || dx < 0 ? BACK - 1 : dy > 0 ? 0 : sel;
  if (dx) return Math.max(0, Math.min(BACK - 1, sel + dx));
  const to = sel + dy * COLS;
  return to < 0 ? BACK : to >= BACK ? BACK : to;
}

const shades = new Map<Sprite, HTMLCanvasElement>();
/** Silueta de las que todavía no ganó. */
function shade(s: Sprite): HTMLCanvasElement {
  let c = shades.get(s);
  if (!c) {
    c = keptCanvas();
    c.width = s.w;
    c.height = s.h;
    const g = c.getContext("2d")!;
    g.drawImage(s.right, 0, 0);
    g.globalCompositeOperation = "source-in";
    px(g, 0, 0, PAL.stoneLight, s.w, s.h);
    shades.set(s, c);
  }
  return c;
}

/** Una vuelta de la vidriera, y desde cuándo hace equilibrio en el borde de la tarima. */
const SHOW = 11;
const TEETERS = 8;
/** Lugar para los brazos abiertos. */
const STUDIO = { w: 34, h: 18 };
let studio: HTMLCanvasElement | null = null;

/** Lo que hace en la vidriera: corre, mira, se alegra y se sienta. */
function showPose(k: number): [Eye, Stance] {
  if (k < 2.6) return ["front", (["runA", "runB", "runC", "runB"] as const)[Math.floor(k * 9) % 4]];
  if (k < 3.6) return ["camera", "stand"];
  if (k < 4.6) return ["back", "stand"];
  if (k < 5.8) return ["happy", Math.floor(k * 6) % 2 ? "tap" : "stand"];
  return [k > 7.4 ? "closed" : "up", "sit"];
}

export function drawWardrobe(g: G, w: number, h: number, list: Status[], sel: number, worn: string, t: number): Hit[] {
  const width = Math.min(w - 8, SHOW_W + COLS * CELL + 22);
  const rows = Math.ceil(list.length / COLS);
  const height = 18 + rows * CELL + 47;
  const p = { x: Math.round(w / 2 - width / 2), y: Math.max(2, Math.round(h / 2 - height / 2)), w: width, h: height };
  drawPanel(g, p, PAL.ember);
  const open = list.filter((s) => s.open).length;
  drawText(g, WORDS.menu.wardrobe, p.x + 8, p.y + 6, PAL.emberLight);
  const count = `${open}/${list.length}`;
  drawText(g, count, p.x + p.w - 8 - textWidth(count), p.y + 6, PAL.ash);

  const hits: Hit[] = [];
  const gx = p.x + p.w - 6 - COLS * CELL;
  const gy = p.y + 16;
  list.forEach((s, i) => {
    const r = { x: gx + (i % COLS) * CELL, y: gy + Math.floor(i / COLS) * CELL, w: CELL - 2, h: CELL - 2, index: i };
    hits.push(r);
    const on = i === sel;
    px(g, r.x, r.y, on ? PAL.emberDeep : PAL.night, r.w, r.h);
    const edge = on ? PAL.emberHot : s.skin.id === worn ? PAL.gold : PAL.stoneDark;
    for (const y of [r.y, r.y + r.h - 1]) px(g, r.x, y, edge, r.w, 1);
    for (const x of [r.x, r.x + r.w - 1]) px(g, x, r.y, edge, 1, r.h);
    const art = bodyOf(s.skin).pose("front");
    g.drawImage(s.open ? art.right : shade(art), r.x + Math.floor((r.w - art.w) / 2) + 1, r.y + r.h - 4 - art.h);
    if (s.skin.id === worn) px(g, r.x + r.w - 5, r.y + 3, PAL.gold, 2, 2);
  });

  // la vidriera, a la izquierda
  const s = list[Math.min(sel, list.length - 1)];
  const cx = p.x + Math.round((gx - p.x) / 2);
  const floor = gy + rows * CELL - 14;
  const k = t % SHOW;
  const teeters = s.open && k > TEETERS;
  // para el equilibrio la tarima se corta debajo de él
  const wide = teeters ? 18 : 38;
  px(g, cx - 19, floor, PAL.stoneLight, wide, 1);
  px(g, cx - 17, floor + 1, PAL.stoneDark, wide - 4, 2);
  const [eye, stance] = showPose(k);
  const art = bodyOf(s.skin).pose(s.open ? eye : "front", s.open ? stance : "stand");
  const zoom = 3;
  g.imageSmoothingEnabled = false;
  if (teeters) {
    studio ??= Object.assign(document.createElement("canvas"), { width: STUDIO.w, height: STUDIO.h });
    const own = studio.getContext("2d")!;
    own.clearRect(0, 0, STUDIO.w, STUDIO.h);
    drawTeetering(own, bodyOf(s.skin), k - TEETERS, STUDIO.w / 2, STUDIO.h);
    g.drawImage(studio, cx - (STUDIO.w / 2) * zoom + 2, floor - STUDIO.h * zoom, STUDIO.w * zoom, STUDIO.h * zoom);
  } else g.drawImage(s.open ? art.right : shade(art), cx - Math.floor((art.w * zoom) / 2) + 2, floor - art.h * zoom, art.w * zoom, art.h * zoom);

  const y = gy + rows * CELL + 1;
  const back = sel === BACK;
  drawText(g, s.open ? s.skin.name : "???", p.x + 8, y, back ? PAL.ash : PAL.gold);
  if (s.open) {
    wrapText(s.skin.id === worn ? `${WORDS.wardrobe.worn} ${s.skin.tip}` : s.skin.tip, p.w - 16).slice(0, 2).forEach((l, i) => drawText(g, l, p.x + 8, y + 8 + i * LINE_H, PAL.bone));
  } else {
    drawText(g, s.ask, p.x + 8, y + 8, PAL.bone);
    if (s.goal > 1) {
      const text = `${s.have}/${s.goal}`;
      const bar = p.w - 22 - textWidth(text);
      px(g, p.x + 8, y + 17, PAL.stoneDark, bar, 3);
      px(g, p.x + 8, y + 17, PAL.firefly, Math.round((bar * s.have) / s.goal), 3);
      drawText(g, text, p.x + p.w - 8 - textWidth(text), y + 16, PAL.ash);
    }
  }
  const r = { x: Math.round(p.x + p.w / 2 - 30), y: p.y + p.h - 15, w: 60, h: 12, index: BACK };
  hits.push(r);
  if (back) {
    px(g, r.x, r.y, PAL.emberDeep, r.w, r.h);
    px(g, r.x, r.y, PAL.ember, 2, r.h);
  }
  drawTextCentered(g, WORDS.menu.back, r.x + r.w / 2, r.y + 3, back ? PAL.emberHot : PAL.bone);
  return hits;
}
