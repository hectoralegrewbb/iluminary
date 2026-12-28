import { rand } from "@/game/decor/kit";
import { PAL } from "@/game/palette";

/** Lo que la guerra y los años le hicieron a la chapa: óxido, tiros y vidrios rotos. */

type G = CanvasRenderingContext2D;
export const px = (g: G, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

/** Manchas de óxido que se comen la chapa y chorrean para abajo. */
export function corrode(g: G, x: number, y: number, w: number, h: number, spots: number, n: number) {
  for (let k = 0; k < spots; k++) {
    const cx = x + rand(n + k * 2.3) * w;
    const cy = y + rand(n + k * 5.1) * h;
    const r = 1.5 + rand(n + k * 3.7) * 3.5;
    for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) {
      const [px0, py0] = [Math.round(cx + i), Math.round(cy + j)];
      if (px0 < x || px0 >= x + w || py0 < y || py0 >= y + h) continue;
      const d = Math.hypot(i / 1.3, j) / r;
      const v = rand(px0 * 3.1 + py0 * 7.7 + n);
      if (d < 0.45 && v > 0.3) px(g, px0, py0, v > 0.75 ? PAL.void : PAL.emberDeep);
      else if (d < 1 && v > 0.25) px(g, px0, py0, v > 0.7 ? PAL.rustLight : PAL.rust);
    }
    const drip = 2 + Math.floor(rand(n + k * 9.1) * 7);
    for (let j = 0; j < drip && cy + r + j < y + h; j++) px(g, cx, cy + r + j, j < drip / 2 ? PAL.rust : PAL.emberDeep);
  }
}

/** Impactos de bala: agujero negro con el borde levantado. */
export function shots(g: G, list: [number, number][]) {
  for (const [x, y] of list) {
    px(g, x - 1, y - 1, PAL.rustLight, 3, 3);
    px(g, x, y - 1, PAL.creamDark);
    px(g, x, y, PAL.void, 1, 1);
  }
}

/** Hueco de ventana sin vidrio, con los dientes que quedaron en el marco. */
export function smashed(g: G, x: number, y: number, w: number, h: number, n: number) {
  px(g, x, y, PAL.void, w, h);
  px(g, x + 1, y + 1, PAL.roadVoid, w - 2, h - 2);
  // un asiento, adentro
  if (rand(n) > 0.4) px(g, x + 2, y + h - 4, PAL.roadDark, 3, 3);
  for (let i = 1; i < w - 1; i++) {
    const low = Math.floor(rand(n + i * 1.9) ** 2 * 5);
    const high = Math.floor(rand(n + i * 4.3) ** 3 * 4);
    if (low) px(g, x + i, y + h - 1 - low, low > 2 ? PAL.roadEdge : "#22304c", 1, low);
    if (high) px(g, x + i, y + 1, "#22304c", 1, high);
  }
}
