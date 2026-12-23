import { T_EMPTY, T_ONEWAY, T_SOLID, buildGrid, cellAt, type Feet, type LevelDef } from "@/game/levelTypes";

/**
 * Balizas: puntos de luz tenue en el borde donde se cae después de un hueco. Con los saltos largos
 * el piso siguiente queda fuera de la luz del robot; la baliza dice adónde ir sin mostrar el camino.
 */

const DROP = 4;
const NEAR = 3;

export function findBeacons(def: LevelDef): Feet[] {
  const grid = buildGrid({ ...def, curtains: [] });
  const at = (x: number, y: number) => cellAt(grid, x, y);
  const open = (x: number, y: number) => at(x, y) === T_EMPTY;
  const list: Feet[] = [];
  for (let y = 2; y < grid.h; y++) {
    for (let x = 1; x < grid.w; x++) {
      const c = at(x, y);
      if (c !== T_SOLID && c !== T_ONEWAY) continue;
      if (!open(x, y - 1) || !open(x, y - 2) || !open(x - 1, y - 1)) continue;
      let deep = true;
      for (let k = 0; k < DROP && deep; k++) deep = at(x - 1, y + k) !== T_SOLID && at(x - 1, y + k) !== T_ONEWAY;
      if (deep && !list.some((b) => Math.abs(b.x - x) <= NEAR && Math.abs(b.y - y) <= NEAR)) list.push({ x, y });
    }
  }
  return list;
}
