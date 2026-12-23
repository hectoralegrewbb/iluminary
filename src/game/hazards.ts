import { T_SPIKE, T_THORN, TILE, cellAt, type Grid } from "@/game/levelTypes";
import { HERO_H, HERO_W } from "@/game/player";

/**
 * ¿El robot toca un cable o una maraña? `grow` agranda la zona que lastima: el juego usa 0
 * y el validador de niveles la sube para medir cuánto margen deja cada sala.
 */
export function touchesHazard(grid: Grid, p: { x: number; y: number }, grow = 0): boolean {
  const x0 = p.x + 1 - grow;
  const y0 = p.y + 2 - grow;
  const x1 = x0 + HERO_W - 2 + grow * 2;
  const y1 = y0 + HERO_H - 3 + grow * 2;
  for (let ty = Math.floor(y0 / TILE); ty <= Math.floor(y1 / TILE); ty++) {
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++) {
      const c = cellAt(grid, tx, ty);
      if (c !== T_SPIKE && c !== T_THORN) continue;
      const hx = tx * TILE + 1;
      const hy = ty * TILE + (c === T_SPIKE ? 4 : 1);
      const hh = c === T_SPIKE ? 4 : 6;
      if (x0 < hx + 6 && x1 > hx && y0 < hy + hh && y1 > hy) return true;
    }
  }
  return false;
}
