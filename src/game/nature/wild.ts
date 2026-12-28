import { T_EMPTY, T_ONEWAY, T_SOLID, T_SPIKE, canGrip, cellAt, type Grid, type LevelDef, type PropDef, type ThemeId } from "@/game/levelTypes";
import { themeOf } from "@/game/themes";
import { hash } from "@/game/themes/kit";

/** Ramas, arbolitos y cables que salen solos de paredes, pisos y techos, a la altura en que el robot los roza al pasar. */

const BRANCH_CHANCE = 0.45;
/** Donde no hay ni hubo tierra: las ramas son hierros de la obra y no sale ningún arbolito. */
const BUILT: readonly ThemeId[] = ["subway", "office", "roof"];
/** Filas de aire entre la rama y el piso: que se la roce al pasar o al saltar. */
const OVER_FLOOR = [2, 6];
const SAPLING_CHANCE = 0.14;
const CABLE_CHANCE = 0.07;
const GAP = 5;
/** Lo que sube un salto doble y lo que avanza, en casillas. */
const JUMP = { up: 9, side: 13 };

/**
 * Las ramas se pisan: donde la pared es lisa, una que acerque a un borde que desde el piso no se
 * alcanza sería un atajo. `floor` es la fila del piso de abajo.
 */
function givesHeight(grid: Grid, x: number, y: number, side: number, floor: number): boolean {
  if (canGrip(grid, x - side, y)) return false;
  const tall = floor - y;
  for (let c = Math.max(0, x - JUMP.side); c <= Math.min(grid.w - 1, x + JUMP.side); c++) {
    for (let r = Math.max(1, floor - JUMP.up - tall); r < floor - JUMP.up; r++) {
      const holds = cellAt(grid, c, r) === T_SOLID || cellAt(grid, c, r) === T_ONEWAY;
      if (holds && cellAt(grid, c, r - 1) !== T_SOLID) return true;
    }
  }
  return false;
}

export function wildProps(def: LevelDef, grid: Grid): PropDef[] {
  if (def.bare) return [];
  const theme = themeOf(def);
  const built = BUILT.includes(theme.id);
  const variant = theme.id === "forest" ? 1 : built ? 2 : 0;
  const out: PropDef[] = [];
  const open = (x: number, y: number) => cellAt(grid, x, y) === T_EMPTY;
  const solid = (x: number, y: number) => x >= 0 && x < grid.w && y >= 0 && y < grid.h && cellAt(grid, x, y) === T_SOLID;
  const seed = def.id * 41;
  const free = (x: number, y: number) => out.every((p) => Math.abs(p.x - x) > GAP || Math.abs(p.y - y) > GAP);
  const kept = [def.spawn, def.goal, ...def.checkpoints];
  /** Piso parejo y despejado, lejos de faroles, decoración y máquinas. */
  const sproutsAt = (x: number, y: number) =>
    [-1, 0, 1].every((k) => solid(x + k, y + 1) && open(x + k, y)) && [1, 2, 3, 4].every((k) => open(x, y - k)) &&
    kept.every((r) => Math.abs(r.x - x) > 3 || Math.abs(r.y - 1 - y) > 3) &&
    [...(def.foes ?? []), ...(def.props ?? []), ...(def.springs ?? []), ...(def.devices ?? [])].every((f) => Math.abs(f.x - x) > 4 || Math.abs(f.y - y) > 3) &&
    out.every((p) => p.kind !== "sapling" || Math.abs(p.x - x) > 8 || Math.abs(p.y - y) > 3);
  for (let y = 2; y < grid.h - 2; y++) {
    for (let x = 1; x < grid.w - 1; x++) {
      if (!open(x, y)) continue;
      const v = hash(x * 3 + seed, y * 7);
      if (theme.id === "city") {
        if (solid(x, y - 1) && v < CABLE_CHANCE && [1, 2, 3, 4, 5].every((k) => open(x, y + k)) && free(x, y)) out.push({ kind: "cable", x, y, len: 2 + Math.floor(hash(y, x) * 3) });
        continue;
      }
      if (v > 1 - SAPLING_CHANCE && sproutsAt(x, y)) {
        out.push({ kind: "sapling", x, y, len: 2 + Math.floor(hash(y, x) * 3), variant });
        continue;
      }
      if (v > BRANCH_CHANCE) continue;
      const side = solid(x - 1, y) && solid(x - 1, y - 1) ? 1 : solid(x + 1, y) && solid(x + 1, y - 1) ? -1 : 0;
      if (!side || ![0, 1, 2, 3, 4].every((k) => open(x + side * k, y) && open(x + side * k, y + 1) && open(x + side * k, y - 1))) continue;
      // solo sobre piso firme: arriba de un pozo parecería un lugar donde caer
      let drop = 0;
      while (drop <= OVER_FLOOR[1] && open(x + side * 2, y + 1 + drop)) drop++;
      if (drop < OVER_FLOOR[0] || drop > OVER_FLOOR[1] || cellAt(grid, x + side * 2, y + 1 + drop) === T_SPIKE) continue;
      if (givesHeight(grid, x, y, side, y + 1 + drop)) continue;
      if (free(x, y)) out.push({ kind: "branch", x, y, flip: side < 0, len: 2 + Math.floor(hash(y, x + 1) * 2), variant });
    }
  }
  // se sacan al final: su lugar ya contó para repartir las ramas, que se pisan
  return built ? out.filter((p) => p.kind !== "sapling") : out;
}
