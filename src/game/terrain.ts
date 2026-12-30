import { createBrush } from "@/game/brush";
import { keptCanvas } from "@/game/keptCanvas";
import { T_SPIKE, T_THORN, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { themeOf, type Theme } from "@/game/themes";
import { backdropOf } from "@/game/themes/backdrops";
import { isSolid, px } from "@/game/themes/kit";

/** Hornea el terreno y los fondos en canvases, una sola vez por nivel. El dibujo lo pone cada tema. */

export function bakeTiles(def: LevelDef, grid: Grid): HTMLCanvasElement {
  const c = keptCanvas();
  c.width = def.w * TILE;
  c.height = def.h * TILE;
  const g = c.getContext("2d")!;
  const paint = (to: CanvasRenderingContext2D) => drawTiles(to, themeOf(def), grid, 0, 0, grid.w, grid.h);
  try {
    const brush = createBrush(c.width, c.height);
    paint(brush.g);
    brush.stampOn(g);
  } catch {
    // un tema que dibuja con algo más que rectángulos lisos: tarda más, pero sale igual
    paint(g);
  }
  return c;
}

/** Pared lisa: una lámina brillante con reflejos cruzados, para que se vea de lejos que ahí no hay agarre. */
function drawSlick(g: CanvasRenderingContext2D, grid: Grid, tx: number, ty: number, theme: Theme) {
  const [base, shine, glint] = theme.skin.slick;
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y, base, TILE, TILE);
  for (let j = 0; j < TILE; j++) {
    const k = (y + j + x) % 24;
    // el reflejo cruza en diagonal y sigue de casilla en casilla
    for (const [at, w] of [[0, 2], [5, 1]] as const) {
      const i = TILE - 1 - ((k + at) % 24);
      if (i >= 0 && i < TILE) px(g, x + i, y + j, shine, Math.min(w, TILE - i), 1);
    }
  }
  for (const [side, edge] of [[-1, 0], [1, TILE - 1]] as const) {
    if (isSolid(grid, tx + side, ty)) continue;
    px(g, x + edge, y, shine, 1, TILE);
    if (ty % 3 === 0) px(g, x + edge, y + 2, glint, 1, 3);
  }
  if (!isSolid(grid, tx, ty - 1)) px(g, x, y, glint, TILE, 1);
}

/** Dibuja las casillas de una zona, menos las vigas, que se mueven (nature/beams.ts). El editor la usa para rehacer solo lo que cambió. */
export function drawTiles(g: CanvasRenderingContext2D, theme: Theme, grid: Grid, x0: number, y0: number, x1: number, y1: number) {
  for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) if (isSolid(grid, tx, ty)) {
    theme.drawSolid(g, grid, tx, ty);
    if (grid.slick[ty * grid.w + tx]) drawSlick(g, grid, tx, ty, theme);
  }
  for (let ty = y0; ty < y1; ty++) {
    for (let tx = x0; tx < x1; tx++) {
      const cell = cellAt(grid, tx, ty);
      if (cell === T_SPIKE) theme.drawSpike(g, tx, ty);
      else if (cell === T_THORN) theme.drawThorn(g, tx, ty);
    }
  }
}

/** Fondo de una capa, más ancho que el nivel porque se mueve más despacio que la cámara. */
export function bakeBackground(def: LevelDef, pxW: number, pxH: number, factor: number, layer: "far" | "near"): HTMLCanvasElement {
  const c = keptCanvas();
  c.width = Math.ceil(pxW * factor + 480);
  c.height = Math.ceil(pxH * factor + 300);
  backdropOf(def).paint(c.getContext("2d")!, c.width, c.height, def.id * 101 + (layer === "far" ? 0 : 7), layer);
  return c;
}
