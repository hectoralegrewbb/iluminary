/**
 * Un pincel que pinta directo en memoria. Hornear el piso de un nivel son cientos de miles de puntos: de a
 * uno sobre un lienzo tardaba hasta un segundo o dos en una PC lenta, justo al entrar al nivel. Sabe lo
 * único que usan los dibujos del piso: elegir un color liso y llenar un rectángulo de píxeles enteros.
 */
type G = CanvasRenderingContext2D;

export type Brush = { g: G; /** Deja lo pintado en un lienzo del mismo tamaño. */ stampOn: (to: G) => void };

/** "#rrggbb" o "#rgb" como lo guarda un lienzo: rojo en el byte más bajo. */
function packed(color: string): number {
  const hex = color.length === 4 ? [...color.slice(1)].map((c) => c + c).join("") : color.slice(1);
  if (!/^[\da-f]{6}$/i.test(hex)) throw new Error(`El pincel no entiende el color ${color}`);
  const n = parseInt(hex, 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
}

export function createBrush(w: number, h: number): Brush {
  const pixels = new Uint32Array(w * h);
  const inks = new Map<string, number>();
  let ink = 0;
  let chosen = "";
  const g = {
    get fillStyle() {
      return chosen;
    },
    set fillStyle(color: string) {
      if (color === chosen) return;
      chosen = color;
      const ready = inks.get(color);
      ink = ready ?? packed(color);
      if (ready === undefined) inks.set(color, ink);
    },
    fillRect(x: number, y: number, rw: number, rh: number) {
      const x0 = Math.max(0, x);
      const x1 = Math.min(w, x + rw);
      const y1 = Math.min(h, y + rh);
      if (x1 <= x0) return;
      for (let row = Math.max(0, y); row < y1; row++) {
        const at = row * w;
        if (x1 - x0 === 1) pixels[at + x0] = ink;
        else pixels.fill(ink, at + x0, at + x1);
      }
    },
  };
  return {
    g: g as unknown as G,
    stampOn: (to) => to.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), w, h), 0, 0),
  };
}
