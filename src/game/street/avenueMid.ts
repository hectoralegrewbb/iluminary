import { dot } from "@/game/decor/kit";
import { T_SOLID, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { hash } from "@/game/themes/kit";
import { indoors, undersides, wall } from "@/game/structure";

/** Detrás de la avenida: el frente al que pertenece cada balcón, las galerías y las columnas de lo que flota. */

type G = CanvasRenderingContext2D;

const PLASTER = "#0d101e";
const PLASTER_DARK = "#0a0c18";
const TRIM = "#1b2036";
const GLASS = "#060811";

/** Un paño de frente: ventana con persiana, dintel y zócalo. */
function bay(g: G, x: number, y: number, w: number, h: number, n: number) {
  dot(g, x, y, PLASTER, w, h);
  dot(g, x, y, TRIM, w, 1);
  dot(g, x, y, TRIM, 1, h);
  dot(g, x + w - 2, y, PLASTER_DARK, 2, h);
  const cols = Math.max(1, Math.floor(w / 26));
  for (let c = 0; c < cols; c++) {
    const cx = Math.round(x + (w * (c + 0.5)) / cols);
    for (let top = y + 6; top + 26 < y + h; top += 40) {
      dot(g, cx - 8, top - 3, TRIM, 16, 2);
      dot(g, cx - 6, top, GLASS, 12, 24);
      const shut = hash(cx + n, top);
      if (shut > 0.55) for (let j = 0; j < 24 * shut; j += 3) dot(g, cx - 6, top + j, PLASTER, 12, 1);
      else dot(g, cx, top, PLASTER, 1, 24);
    }
  }
}

export function avenueMid(g: G, def: LevelDef, grid: Grid) {
  const seed = def.id * 17;
  const H = grid.h * TILE;
  wall(g, grid, indoors(grid), seed, (x, y, tx, ty) => {
    // galería: azulejos hasta media altura y molduras arriba
    dot(g, x, y, hash(tx >> 2, ty >> 2) > 0.5 ? "#0b0e1b" : "#0c0f1d", TILE, TILE);
    if (ty % 7 === 0) dot(g, x, y + 6, "#171c30", TILE, 1);
    if (ty % 7 > 3) {
      dot(g, x, y, "#080a14", TILE, 1);
      dot(g, x + (ty % 2 ? 0 : 4), y, "#080a14", 1, TILE);
    }
    if (tx % 13 === 0) dot(g, x, y, "#151a2d", 3, TILE);
  });
  const list = undersides(grid);
  for (const u of list) {
    const x0 = u.x0 * TILE, w = (u.x1 - u.x0 + 1) * TILE, y = u.y * TILE;
    const foot = u.gap === 999 ? H : y + (u.gap + 1) * TILE;
    if (u.oneway) {
      if (u.gap < 3) continue;
      // el balcón sale de un frente; no se dibuja donde ya hay pared
      bay(g, x0 - 6, y - 40, w + 12, foot - y + 40, u.x0 + seed);
    } else if (u.gap > 4) {
      // columna de hierro remachada
      const cx = Math.round(x0 + w / 2);
      dot(g, cx - 5, y + TILE, PLASTER_DARK, 10, foot - y);
      dot(g, cx - 5, y + TILE, TRIM, 1, foot - y);
      for (let j = y + 14; j < foot; j += 16) for (const o of [-3, 2]) dot(g, cx + o, j, TRIM);
      for (let i = 0; i < 9; i++) dot(g, cx - 5 - i, y + TILE + i, PLASTER_DARK, 1, 9 - i);
      for (let i = 0; i < 9; i++) dot(g, cx + 5 + i, y + TILE + i, PLASTER_DARK, 1, 9 - i);
    }
  }
  // lo que quedó delante de un bloque se borra solo: el terreno se pinta encima
  for (let ty = 0; ty < grid.h; ty++) for (let tx = 0; tx < grid.w; tx++) if (cellAt(grid, tx, ty) === T_SOLID) g.clearRect(tx * TILE, ty * TILE, TILE, TILE);
}
