import { T_ONEWAY, T_SPIKE, T_THORN, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { themeOf, type Theme } from "@/game/themes";
import { backdropOf } from "@/game/themes/backdrops";
import { isSolid } from "@/game/themes/kit";

/** Hornea el terreno y los fondos en canvases, una sola vez por nivel. El dibujo lo pone cada tema. */

export function bakeTiles(def: LevelDef, grid: Grid): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = def.w * TILE;
  c.height = def.h * TILE;
  drawTiles(c.getContext("2d")!, themeOf(def), grid, 0, 0, grid.w, grid.h);
  return c;
}

/** Dibuja las casillas de una zona. El editor la usa para rehacer solo lo que cambió. */
export function drawTiles(g: CanvasRenderingContext2D, theme: Theme, grid: Grid, x0: number, y0: number, x1: number, y1: number) {
  for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) if (isSolid(grid, tx, ty)) theme.drawSolid(g, grid, tx, ty);
  for (let ty = y0; ty < y1; ty++) {
    for (let tx = x0; tx < x1; tx++) {
      const cell = cellAt(grid, tx, ty);
      if (cell === T_ONEWAY) theme.drawGirder(g, tx, ty, grid);
      else if (cell === T_SPIKE) theme.drawSpike(g, tx, ty);
      else if (cell === T_THORN) theme.drawThorn(g, tx, ty);
    }
  }
}

/** Fondo de una capa, más ancho que el nivel porque se mueve más despacio que la cámara. */
export function bakeBackground(def: LevelDef, pxW: number, pxH: number, factor: number, layer: "far" | "near"): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.ceil(pxW * factor + 480);
  c.height = Math.ceil(pxH * factor + 300);
  backdropOf(def).paint(c.getContext("2d")!, c.width, c.height, def.id * 101 + (layer === "far" ? 0 : 7), layer);
  return c;
}
