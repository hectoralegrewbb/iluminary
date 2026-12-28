import { T_ONEWAY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import { PAL } from "@/game/palette";
import { hash, isSolid, px, type Theme } from "@/game/themes/kit";
import { drawCable, drawTangle } from "@/game/themes/ruins";

/** Avenida: asfalto partido con el adoquín viejo abajo, veredas de baldosa y frentes con molduras. */

type G = CanvasRenderingContext2D;

/** De a tramos, la calle es calzada o vereda. */
const isSidewalk = (tx: number, ty: number) => hash(Math.floor(tx / 11), ty * 3 + 5) > 0.45;

/** Una hilera de adoquines, corrida medio adoquín según la fila. */
function cobbles(g: G, x: number, y: number, row: number) {
  for (let i = 0; i < TILE; i++) {
    const k = (x + i + (row % 2) * 2) % 5;
    const stone = Math.floor((x + i + (row % 2) * 2) / 5);
    if (k === 4) continue;
    const lit = hash(stone, row) > 0.6;
    px(g, x + i, y, k === 0 || k === 3 ? PAL.cobble : lit ? PAL.cobbleLight : PAL.cobble);
    px(g, x + i, y + 1, PAL.cobble);
  }
}

function drawSolid(g: G, grid: Grid, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  const up = isSolid(grid, tx, ty - 1);
  const down = isSolid(grid, tx, ty + 1) || ty + 1 >= grid.h;
  const left = isSolid(grid, tx - 1, ty);
  const right = isSolid(grid, tx + 1, ty);
  const deep = up && isSolid(grid, tx, ty - 2) && left && right;
  px(g, x, y, deep ? PAL.roadDeep : PAL.roadDark, TILE, TILE);
  // sillares grandes, con la junta apenas marcada
  for (let j = 0; j < TILE; j++) {
    const gy = y + j;
    const row = Math.floor(gy / 12);
    for (let i = 0; i < TILE; i++) {
      const gx = x + i;
      const n = hash(gx, gy);
      if (gy % 12 === 11 || (gx + (row % 2) * 11) % 22 === 21) px(g, gx, gy, deep ? PAL.roadVoid : PAL.roadDeep);
      else if (n > 0.965) px(g, gx, gy, deep ? PAL.roadDark : PAL.road);
    }
  }
  // un caño de luz que quedó a la vista
  if (deep && ty % 9 === 4 && hash(Math.floor(tx / 7), ty) > 0.72) {
    px(g, x, y + 3, PAL.roadDark, TILE, 2);
    if (tx % 7 === 3) px(g, x + 3, y + 2, PAL.paintDark, 2, 4);
  }
  if (!up) {
    const walk = isSidewalk(tx, ty);
    px(g, x, y, PAL.roadEdge, TILE, 1);
    if (walk) {
      // baldosa de vainillas: tres rayitas por baldosa
      px(g, x, y + 1, PAL.roadLight, TILE, 3);
      for (let i = 0; i < TILE; i++) {
        const k = (x + i) % 8;
        if (k === 7) px(g, x + i, y + 1, PAL.roadDark, 1, 3);
        else if (k % 2) px(g, x + i, y + 2, PAL.road, 1, 1);
      }
      px(g, x, y + 4, PAL.roadDark, TILE, 1);
      if (hash(tx, ty * 5) > 0.86) {
        const w = 2 + Math.floor(hash(ty, tx) * 4);
        px(g, x + 1, y, PAL.roadVoid, w, 1);
        px(g, x + 1, y + 1, PAL.cobble, w, 2);
      }
    } else {
      const bare = hash(Math.floor(tx / 2), ty * 7) > 0.62;
      if (bare) {
        cobbles(g, x, y, 0);
        cobbles(g, x, y + 3, 1);
        px(g, x, y + 2, PAL.roadVoid, TILE, 1);
        px(g, x, y + 5, PAL.roadVoid, TILE, 1);
      } else {
        px(g, x, y + 1, PAL.road, TILE, 3);
        cobbles(g, x, y + 4, 1);
        // la raya del medio, gastada
        for (let i = 0; i < TILE; i++) if ((x + i) % 26 < 12 && hash(x + i, ty) > 0.18) px(g, x + i, y, PAL.creamDark);
      }
    }
  }
  if (!left) {
    px(g, x, y + (up ? 0 : 1), PAL.roadLight, 1, TILE - (up ? 0 : 1));
    if (!up) px(g, x, y, PAL.cream, 2, 1);
  }
  if (!right) {
    px(g, x + TILE - 1, y + (up ? 0 : 1), PAL.roadVoid, 1, TILE - (up ? 0 : 1));
    if (!up) px(g, x + TILE - 2, y, PAL.creamDark, 2, 1);
  }
  // molduras de frente en las paredes altas
  if (up && (!left || !right) && ty % 5 === 2) {
    px(g, x - (left ? 0 : 1), y, PAL.creamDark, TILE + (left ? 0 : 1) + (right ? 0 : 1), 1);
    px(g, x, y + 1, PAL.road, TILE, 1);
    px(g, x, y + 2, PAL.roadVoid, TILE, 1);
  }
  if (!down) {
    px(g, x, y + TILE - 1, PAL.roadVoid, TILE, 1);
    if (hash(x, y) > 0.72) px(g, x + 2 + Math.floor(hash(y, x) * 4), y + TILE, PAL.rust, 1, 2 + Math.floor(hash(x, y + 1) * 3));
  }
}

/** Balcón de hierro: piso fino con volutas abajo. */
function drawGirder(g: G, tx: number, ty: number, grid: Grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y, PAL.metalLight, TILE, 1);
  px(g, x, y + 1, PAL.metalDark, TILE, 1);
  px(g, x, y + 2, PAL.roadVoid, TILE, 1);
  for (const o of [0, 4]) {
    px(g, x + o, y + 3, PAL.metalDark, 1, 1);
    px(g, x + o + 1, y + 4, PAL.metal, 2, 1);
    px(g, x + o + 3, y + 3, PAL.metalDark, 1, 1);
  }
  if (cellAt(grid, tx - 1, ty) !== T_ONEWAY) px(g, x, y, PAL.void, 1, 5);
  if (cellAt(grid, tx + 1, ty) !== T_ONEWAY) px(g, x + TILE - 1, y, PAL.void, 1, 5);
}

export const avenue: Theme = {
  id: "avenue",
  light: 0,
  safe: false,
  drawSolid,
  drawGirder,
  drawSpike: drawCable,
  drawThorn: drawTangle,
  wild: ["grass", "grass", "sprout", "flower", "fern", "grass", "mushroom"],
  critters: ["mouse", "snail"],
  trace: null,
  grass: { cover: 0.34, height: [2, 4], tones: [PAL.moss, PAL.moss, PAL.mossLight], tip: PAL.leaf },
  litter: [PAL.ashDark, PAL.emberDeep, PAL.ashDark, PAL.creamDark],
  hangs: "vine",
  floats: "moth",
  lamp: "lamp",
  spark: PAL.sparkLight,
  motes: [PAL.roadEdge, PAL.ashDark, PAL.roadLight],
  skin: {
    mover: [PAL.gold, PAL.paint, PAL.paintDark],
    crumble: [PAL.roadEdge, PAL.roadLight, PAL.roadDark],
    spring: [PAL.rustLight, PAL.rust],
    curtain: [PAL.roadDark, PAL.roadDeep, PAL.void, PAL.emberDeep],
    beacon: [PAL.gold, PAL.emberDark, PAL.roadEdge],
    gate: [PAL.metalLight, PAL.metal, PAL.metalDark],
    slick: [PAL.metalDark, PAL.metal, PAL.metalLight],
  },
};
