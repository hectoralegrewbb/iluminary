import { LEVELS } from "@/game/levels";
import { T_SOLID, TILE, cellAt, staticGrid, type Grid } from "@/game/levelTypes";
import { HERO_H, HERO_W, createPlayer, stepPlayer } from "@/game/player";

/**
 * Un robot que solo sabe trepar: se pega a cada pared y salta siempre de la misma. Si sube más que un
 * salto doble por una pared suelta, el nivel tiene un atajo. Entre dos paredes enfrentadas se puede.
 */

/** Filas que ya se suben sin trepar, con salto y salto en el aire. */
const FAIR = 9;
const SHAFT = 10;
const DT = 1 / 60;

/** Filas que sube desde la fila `y`, pegado al costado `side` de la columna `x`. */
function climb(grid: Grid, x: number, y: number, side: 1 | -1): number {
  const p = createPlayer(0, 0);
  p.x = side > 0 ? (x + 1) * TILE : x * TILE - HERO_W;
  p.y = y * TILE - HERO_H;
  p.jumps = 0;
  const from = p.y;
  let best = p.y;
  for (let n = 0; n < 900; n++) {
    const touching = side > 0 ? p.wallL : p.wallR;
    stepPlayer(p, { moveX: -side, up: false, down: false, jump: true, jumpPressed: touching && p.vy > -40, dashPressed: false }, grid, [], DT);
    // solo cuenta lo que sube con esa pared: el salto en el aire se lo sacamos
    p.jumps = 0;
    best = Math.min(best, p.y);
    if (p.grounded || p.y > from + 6 * TILE) break;
  }
  return (from - best) / TILE;
}

export function checkClimbs(a: number, b: number): boolean {
  let bad = 0;
  for (let i = a - 1; i < b; i++) {
    const def = LEVELS[i];
    const grid = staticGrid(def);
    const solid = (x: number, y: number) => cellAt(grid, x, y) === T_SOLID;
    let walls = 0;
    let most = 0;
    for (const side of [1, -1] as const) {
      for (let x = 0; x < grid.w; x++) {
        const face = (y: number) => y < grid.h && solid(x, y) && x + side >= 0 && x + side < grid.w && !solid(x + side, y);
        const lone = (y: number) => {
          for (let k = 2; k <= SHAFT + 1; k++) if (solid(x + side * k, y)) return false;
          return true;
        };
        for (let y = 0; y < grid.h; y++) {
          if (!face(y) || !lone(y)) continue;
          const top = y;
          while (face(y + 1) && lone(y + 1)) y++;
          const rows = Math.min(y + 1 - top, climb(grid, x, y, side));
          if (rows <= FAIR) continue;
          walls++;
          most = Math.max(most, rows);
        }
      }
    }
    if (walls) bad++;
    console.log(`${walls ? "MAL" : "ok "} ${String(i + 1).padStart(2)} ${def.name.padEnd(18)} ${walls ? `${walls} paredes sueltas se trepan, hasta ${Math.round(most)} casillas` : "sin atajos por las paredes"}`);
  }
  return !bad;
}
