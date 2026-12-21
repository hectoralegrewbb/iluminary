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
    const data = img!.data;
    const shadows = TINTS.map((t) => TINT_SHADOW[t]);
    let p = 0;
    for (let y = 0; y < H; y++) {
      const row = (y >> 1) * hw;
      const by = (y & 3) * 4;
      for (let x = 0; x < W; x++) {
        const i = row + (x >> 1);
        const level = (1 - keep[i]) * 3.3;
        let band = Math.floor(level + BAYER[by + (x & 3)] - 0.5);
        if (band < 0) band = 0;
        else if (band > 3) band = 3;
        if (band === 0) {
          data[p] = 5;
          data[p + 1] = 4;
          data[p + 2] = 10;
        } else {
          const s = shadows[tint[i]];
          data[p] = s[0];
          data[p + 1] = s[1];
          data[p + 2] = s[2];
        }
        data[p + 3] = BAND_ALPHA[band];
        p += 4;
      }
    }
    ctx.putImageData(img!, 0, 0);
    return canvas;
  }

  return { resize, render };
}
