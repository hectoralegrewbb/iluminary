import { rand } from "@/game/decor/kit";
import { keptCanvas } from "@/game/keptCanvas";
import { PAL } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";

/** Taller de chatarra: piezas con contorno, brillo, sombra y óxido para armar máquinas grandes. */

type G = CanvasRenderingContext2D;
/** Luz, cuerpo y sombra. */
export type Metal = [string, string, string];

const px = (g: G, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

export function forge(w: number, h: number, paint: (g: G) => void): Sprite {
  const right = keptCanvas();
  right.width = w;
  right.height = h;
  paint(right.getContext("2d")!);
  const left = keptCanvas();
  left.width = w;
  left.height = h;
  const g = left.getContext("2d")!;
  g.translate(w, 0);
  g.scale(-1, 1);
  g.drawImage(right, 0, 0);
  return { right, left, w, h };
}

/** Chapa. `wear` es qué parte está comida por el óxido. */
export function box(g: G, x: number, y: number, w: number, h: number, [hi, mid, lo]: Metal, wear = 0.06) {
  px(g, x, y, PAL.void, w, h);
  px(g, x + 1, y + 1, mid, w - 2, h - 2);
  px(g, x + 1, y + 1, hi, w - 2, 1);
  px(g, x + 1, y + h - 2, lo, w - 2, 1);
  px(g, x + w - 2, y + 1, lo, 1, h - 2);
  for (let j = 2; j < h - 2; j++) for (let i = 1; i < w - 2; i++) if (rand((x + i) * 3.1 + (y + j) * 17.7) < wear) px(g, x + i, y + j, rand(i + j * 5) > 0.5 ? PAL.rust : lo);
}

export function disc(g: G, cx: number, cy: number, r: number, [hi, mid, lo]: Metal) {
  for (let y = -r - 1; y <= r + 1; y++) {
    for (let x = -r - 1; x <= r + 1; x++) {
      const d = Math.hypot(x, y);
      if (d > r + 0.9) continue;
      px(g, cx + x, cy + y, d > r - 0.2 ? PAL.void : x + y < -r * 0.7 ? hi : x + y > r * 0.6 ? lo : mid);
    }
  }
}

/** Caño, pata o brazo entre dos puntos. */
export function bar(g: G, x0: number, y0: number, x1: number, y1: number, thick: number, [hi, mid]: Metal) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  const at = (i: number) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n];
  for (let i = 0; i <= n; i++) px(g, at(i)[0] - 1, at(i)[1] - 1, PAL.void, thick + 2, thick + 2);
  for (let i = 0; i <= n; i++) px(g, at(i)[0], at(i)[1], mid, thick, thick);
  for (let i = 0; i <= n; i++) px(g, at(i)[0], at(i)[1], hi);
}

export function gear(g: G, cx: number, cy: number, r: number, metal: Metal) {
  const teeth = Math.round(r * 1.5);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    px(g, cx + Math.cos(a) * (r + 1.4) - 1, cy + Math.sin(a) * (r + 1.4) - 1, PAL.void, 3, 3);
  }
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    px(g, cx + Math.cos(a) * (r + 1), cy + Math.sin(a) * (r + 1), metal[1]);
  }
  disc(g, cx, cy, r, metal);
  disc(g, cx, cy, Math.max(1, Math.round(r * 0.3)), [PAL.night, PAL.night, PAL.night]);
}

/** Musgo de cuando había sol: hace mucho que está seco. */
export function moss(g: G, x: number, y: number, w: number) {
  for (let i = 0; i < w; i++) {
    const v = rand(x + i * 2.3 + y);
    if (v < 0.25) continue;
    px(g, x + i, y, "#5b5344");
    if (v > 0.6) px(g, x + i, y - 1, v > 0.85 ? "#8d8062" : "#6f6550");
    if (v > 0.75) px(g, x + i, y + 1, "#453f38");
  }
}
