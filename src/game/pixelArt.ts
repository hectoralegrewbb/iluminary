import { keptCanvas } from "@/game/keptCanvas";

/** Convierte una matriz de caracteres en un canvas. Cada letra es un color. */

export type ColorMap = Record<string, string>;

export type Sprite = { right: HTMLCanvasElement; left: HTMLCanvasElement; w: number; h: number };

export function bake(rows: string[], colors: ColorMap): Sprite {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const right = keptCanvas();
  right.width = w;
  right.height = h;
  const g = right.getContext("2d")!;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const c = colors[rows[y][x]];
      if (!c) continue;
      g.fillStyle = c;
      g.fillRect(x, y, 1, 1);
    }
  }
  const left = keptCanvas();
  left.width = w;
  left.height = h;
  const lg = left.getContext("2d")!;
  lg.translate(w, 0);
  lg.scale(-1, 1);
  lg.drawImage(right, 0, 0);
  return { right, left, w, h };
}
