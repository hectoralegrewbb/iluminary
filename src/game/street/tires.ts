import { T_EMPTY, T_ONEWAY, T_SOLID, TILE, cellAt, type Feet, type Grid } from "@/game/levelTypes";

/**
 * El camino de una rueda suelta. Se calcula una vez, al armar el nivel, y después solo se recorre: así
 * depende del reloj, como todas las máquinas, y se le puede aprender el ritmo.
 */

export const TIRE_R = 5;
/** Un poco más lenta que b10s: de atrás no lo alcanza, de frente llega rápido. */
const SPEED = 82;
const GRAVITY = 430;
const BOUNCE = 0.36;
/** Cuadros por segundo del camino guardado. */
export const TIRE_FPS = 60;
const MAX_TIME = 14;
/** Tiembla este rato antes de soltarse. */
export const TIRE_WARN = 0.7;

export type Step = { x: number; y: number };

/** Rueda desde su casilla hasta chocar, caer en un pozo o recorrer `reach` casillas. */
export function tirePath(from: Feet, dir: 1 | -1, reach: number, grid: Grid): Step[] {
  const dt = 1 / TIRE_FPS;
  const at = (x: number, y: number) => cellAt(grid, Math.floor(x / TILE), Math.floor(y / TILE));
  const holds = (x: number, y: number) => [T_SOLID, T_ONEWAY].includes(at(x, y));
  let x = from.x * TILE + TILE / 2;
  let y = (from.y + 1) * TILE - TIRE_R;
  let vy = 0;
  const out: Step[] = [{ x, y }];
  for (let i = 0; i < MAX_TIME * TIRE_FPS; i++) {
    const nx = x + dir * SPEED * dt;
    // un escalón de una casilla la frena igual que una pared
    if (at(nx + dir * TIRE_R, y) === T_SOLID || Math.abs(nx - out[0].x) > reach * TILE) break;
    x = nx;
    vy += GRAVITY * dt;
    const ny = y + vy * dt;
    if (vy > 0 && [-2, 2].some((o) => holds(x + o, ny + TIRE_R)) && ![-2, 2].some((o) => holds(x + o, y + TIRE_R - 1))) {
      y = Math.floor((ny + TIRE_R) / TILE) * TILE - TIRE_R;
      vy = vy > 90 ? -vy * BOUNCE : 0;
    } else y = ny;
    out.push({ x, y });
    // pinches, marañas o el fondo: ahí termina
    if (y > grid.h * TILE + 20 || ![T_EMPTY, T_ONEWAY].includes(at(x, y + 2))) break;
  }
  return out;
}
