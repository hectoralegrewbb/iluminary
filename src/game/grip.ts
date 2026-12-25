import { T_SOLID, cellAt, staticGrid, type Grid, type LevelDef, type TRect } from "@/game/levelTypes";

/**
 * Qué paredes se vuelven lisas en la ciudad y el bosque. Una pared suelta se treparía entera saltando
 * siempre de la misma, y con eso se saltean salas. Queda con agarre lo que está pensado para subir:
 * los pozos (dos paredes enfrentadas) y el borde de arriba de cada paredón, para salvar un salto corto.
 */

/** Más baja que esto no saltea nada. */
const TALL = 7;
/** Hasta qué ancho dos paredes enfrentadas son un pozo. */
const SHAFT = 10;
/** Alto mínimo del tramo enfrentado para contar como pozo. */
const SHAFT_TALL = 5;
/** Filas con agarre en el borde de arriba. */
const LEDGE = 3;

const solid = (grid: Grid, x: number, y: number) => cellAt(grid, x, y) === T_SOLID;

function facesWall(grid: Grid, x: number, y: number, side: 1 | -1): boolean {
  for (let k = 1; k <= SHAFT; k++) if (solid(grid, x + side * (k + 1), y)) return true;
  return false;
}

/** Filas lisas de una cara que va de `y0` a `y1`. */
function slickRows(grid: Grid, x: number, y0: number, y1: number, side: 1 | -1): [number, number][] {
  if (y1 - y0 + 1 < TALL) return [];
  const from = solid(grid, x, y0 - 1) ? y0 : y0 + LEDGE;
  const out: [number, number][] = [];
  const add = (a: number, b: number) => {
    const last = out[out.length - 1];
    if (last && last[1] === a - 1) last[1] = b;
    else if (a <= b) out.push([a, b]);
  };
  for (let y = from; y <= y1; ) {
    const paired = facesWall(grid, x, y, side);
    let end = y;
    while (end < y1 && facesWall(grid, x, end + 1, side) === paired) end++;
    if (!paired || end - y + 1 < SHAFT_TALL) add(y, end);
    y = end + 1;
  }
  return out;
}

export function slickWalls(def: LevelDef): TRect[] {
  const grid = staticGrid(def);
  const out: TRect[] = [];
  for (const side of [1, -1] as const) {
    for (let x = 0; x < grid.w; x++) {
      const open = (y: number) => y < grid.h && solid(grid, x, y) && x + side >= 0 && x + side < grid.w && !solid(grid, x + side, y);
      for (let y = 0; y < grid.h; y++) {
        if (!open(y)) continue;
        const y0 = y;
        while (open(y + 1)) y++;
        for (const [a, b] of slickRows(grid, x, y0, y, side)) out.push({ x, y: a, w: 1, h: b - a + 1 });
      }
    }
  }
  return out;
}
