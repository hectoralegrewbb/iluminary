import type { Chunk } from "@/game/compose";
import type { Thing } from "@/game/levelDoc";
import type { ThingKind, ThingProps } from "@/game/elements";

/**
 * Dibuja una sala con trazos en vez de texto. Las columnas y filas arrancan en 0, arriba a la izquierda,
 * y los rangos incluyen las dos puntas. La fila de un piso es la que se pisa.
 */
export type Pen = {
  /** Rectángulo de casillas. */
  fill: (x0: number, y0: number, x1: number, y1: number, ch?: string) => void;
  /** Piso macizo hasta abajo. */
  ground: (x0: number, x1: number, y: number) => void;
  /** Plataforma que flota. */
  slab: (x0: number, x1: number, y: number, thick?: number) => void;
  /** Fila de un solo tipo de casilla. */
  row: (x0: number, x1: number, y: number, ch: string) => void;
  /** Pozo con pinches: el piso queda en `y`. */
  pit: (x0: number, x1: number, y: number) => void;
  fly: (x: number, y: number) => void;
  /** Inicio, farol o salida, parado en la fila `floor`. */
  mark: (ch: "P" | "F" | "G", x: number, floor: number) => void;
  /** Cosa apoyada sobre el piso de la fila `floor`. */
  on: (kind: ThingKind, x: number, floor: number, props?: ThingProps) => void;
  /** Cosa en el aire, colgada o zona. */
  at: (kind: ThingKind, x: number, y: number, props?: ThingProps) => void;
};

/** Un lápiz sobre un mapa que ya existe. */
export function penOn(grid: string[][], things: Thing[]): Pen {
  const [w, h] = [grid[0].length, grid.length];
  const fill: Pen["fill"] = (x0, y0, x1, y1, ch = "#") => {
    for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) grid[y][x] = ch;
  };
  return {
    fill,
    ground: (x0, x1, y) => fill(x0, y, x1, h - 1),
    slab: (x0, x1, y, thick = 2) => fill(x0, y, x1, y + thick - 1),
    row: (x0, x1, y, ch) => fill(x0, y, x1, y, ch),
    pit: (x0, x1, y) => {
      fill(x0, y, x1, h - 1);
      fill(x0, y - 1, x1, y - 1, "^");
    },
    fly: (x, y) => fill(x, y, x, y, "*"),
    mark: (ch, x, floor) => fill(x, floor - 1, x, floor - 1, ch),
    on: (kind, x, floor, props) => things.push({ kind, x, y: floor - 1, ...props }),
    at: (kind, x, y, props) => things.push({ kind, x, y, ...props }),
  };
}

export function sketch(w: number, h: number, draw: (p: Pen) => void): Chunk {
  const grid = Array.from({ length: h }, () => Array.from({ length: w }, () => "."));
  const things: Thing[] = [];
  draw(penOn(grid, things));
  return { rows: grid.map((r) => r.join("")), things };
}
