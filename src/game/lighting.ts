import { TINT_SHADOW, type Tint } from "@/game/palette";

/**
 * Luz pixelada: un mapa de intensidad a media resolución que se cuantiza en 4 bandas
 * con tramado ordenado (Bayer 4x4). Nada de degradés suaves.
 */

export type Light = { x: number; y: number; r: number; a: number; tint: Tint };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const BAND_ALPHA = [250, 178, 96, 0];
const TINTS: Tint[] = ["ember", "spark", "gold", "rose", "life"];

export type Lighting = {
  resize: (w: number, h: number) => void;
  render: (lights: Light[], camX: number, camY: number, ambient: number) => HTMLCanvasElement;
};

export function intensityAt(lights: Light[], x: number, y: number): number {
  let keep = 1;
  for (const L of lights) {
    const d2 = (L.x - x) ** 2 + (L.y - y) ** 2;
    if (d2 >= L.r * L.r) continue;
    const f = 1 - d2 / (L.r * L.r);
    keep *= 1 - Math.min(1, L.a * f);
  }
  return 1 - keep;
}

/** Color ya armado (ABGR) para cada tinte y banda. */
const shades = new Uint32Array(TINTS.flatMap((t) => BAND_ALPHA.map((a, band) => {
  const [r, g, b] = band ? TINT_SHADOW[t] : [5, 4, 10];
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
})));
const bandOf = (v: number) => (v < 1 ? 0 : v < 2 ? 1 : v < 3 ? 2 : 3);

export function createLighting(): Lighting {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  let W = 0;
  let H = 0;
  let hw = 0;
  let hh = 0;
  let keep = new Float32Array(0);
  let best = new Float32Array(0);
  let tint = new Uint8Array(0);
  let img: ImageData | null = null;
  let pixels = new Uint32Array(0);

  function resize(w: number, h: number) {
    if (w === W && h === H) return;
    W = w;
    H = h;
    canvas.width = w;
    canvas.height = h;
    hw = Math.ceil(w / 2);
    hh = Math.ceil(h / 2);
    keep = new Float32Array(hw * hh);
    best = new Float32Array(hw * hh);
    tint = new Uint8Array(hw * hh);
    img = ctx.createImageData(w, h);
    pixels = new Uint32Array(img.data.buffer);
  }

  function render(lights: Light[], camX: number, camY: number, ambient: number) {
    keep.fill(1 - ambient);
    best.fill(0);
    tint.fill(0);
    for (const L of lights) {
      if (L.a <= 0.01 || L.r < 1) continue;
      const lx = (L.x - camX) / 2;
      const ly = (L.y - camY) / 2;
      const lr = L.r / 2;
      const x0 = Math.max(0, Math.floor(lx - lr));
      const x1 = Math.min(hw - 1, Math.ceil(lx + lr));
      const y0 = Math.max(0, Math.floor(ly - lr));
      const y1 = Math.min(hh - 1, Math.ceil(ly + lr));
      if (x0 > x1 || y0 > y1) continue;
      const r2 = lr * lr;
      const ti = TINTS.indexOf(L.tint);
      for (let y = y0; y <= y1; y++) {
        const dy = y + 0.5 - ly;
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - lx;
          const d2 = dx * dx + dy * dy;
          if (d2 >= r2) continue;
          const v = Math.min(1, L.a * (1 - d2 / r2));
          const i = y * hw + x;
          keep[i] *= 1 - v;
          if (v > best[i]) {
            best[i] = v;
            tint[i] = ti;
          }
        }
      }
    }
    // cada casilla de luz son 2x2 píxeles: la cuenta se hace una vez y solo cambia el tramado
    for (let hy = 0; hy < hh; hy++) {
      for (let row = 0; row < 2; row++) {
        const y = hy * 2 + row;
        if (y >= H) break;
        const by = (y & 3) * 4;
        let p = y * W;
        const end = p + W;
        let i = hy * hw;
        for (let hx = 0; p < end; hx++, i++) {
          const level = (1 - keep[i]) * 3.3 - 0.5;
          const own = tint[i] * 4;
          const bx = (hx & 1) * 2;
          pixels[p++] = shades[own + bandOf(level + BAYER[by + bx])];
          if (p < end) pixels[p++] = shades[own + bandOf(level + BAYER[by + bx + 1])];
        }
      }
    }
    ctx.putImageData(img!, 0, 0);
    return canvas;
  }

  return { resize, render };
}
