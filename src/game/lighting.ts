import { TINT_SHADOW, type Tint } from "@/game/palette";

/**
 * Luz pixelada: un mapa de intensidad a media resolución que se cuantiza en 4 bandas
 * con tramado ordenado (Bayer 4x4). Nada de degradés suaves.
 */

export type Light = { x: number; y: number; r: number; a: number; tint: Tint };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BAND_ALPHA = [250, 178, 96, 0];
const TINTS: Tint[] = ["ember", "spark", "gold", "rose", "life", "violet", "sky", "rust"];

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

/** La luz junta en una casilla, en dieciseisavos de banda: va de `DARKEST`, sin nada, a 45, con todo. */
const DARKEST = -8;
const STEPS = 54;
const stepOf = (keep: number) => Math.floor(((1 - keep) * 3.3 - 0.5) * 16 + 0.5) - DARKEST;

/** Color ya armado (ABGR) para cada tinte, cantidad de luz y lugar del tramado. */
const shades = new Uint32Array(TINTS.length * STEPS * 16);
TINTS.forEach((name, ti) => {
  for (let step = 0; step < STEPS; step++) for (let at = 0; at < 16; at++) {
    const band = Math.max(0, Math.min(3, (step + DARKEST + BAYER[at]) >> 4));
    const [r, g, b] = band ? TINT_SHADOW[name] : [5, 4, 10];
    shades[(ti * STEPS + step) * 16 + at] = ((BAND_ALPHA[band] << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }
});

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
  /** Qué tramo de cada fila de casillas tocó alguna luz. */
  let from = new Int32Array(0);
  let to = new Int32Array(0);
  let img: ImageData | null = null;
  let pixels = new Uint32Array(0);
  /** La oscuridad sin ninguna luz, y para qué claridad se hizo. */
  let bare = new Uint32Array(0);
  let bareFor = -1;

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
    from = new Int32Array(hh);
    to = new Int32Array(hh);
    img = ctx.createImageData(w, h);
    pixels = new Uint32Array(img.data.buffer);
    bare = new Uint32Array(pixels.length);
    bareFor = -1;
  }

  /** Pinta un tramo de una fila de casillas. Cada una son 2x2 píxeles: la cuenta se hace una vez y solo cambia el tramado. */
  function paint(hy: number, x0: number, x1: number) {
    const above = ((hy * 2) & 3) * 4;
    const below = above + 4;
    const low = hy * 2 + 1 < H;
    let i = hy * hw + x0;
    let p = hy * 2 * W + x0 * 2;
    for (let hx = x0; hx <= x1; hx++, i++, p += 2) {
      const own = (tint[i] * STEPS + stepOf(keep[i])) * 16 + (hx & 1) * 2;
      const wide = hx * 2 + 1 < W;
      pixels[p] = shades[own + above];
      if (wide) pixels[p + 1] = shades[own + above + 1];
      if (!low) continue;
      pixels[p + W] = shades[own + below];
      if (wide) pixels[p + W + 1] = shades[own + below + 1];
    }
  }

  function render(lights: Light[], camX: number, camY: number, ambient: number) {
    keep.fill(1 - ambient);
    best.fill(0);
    tint.fill(0);
    if (bareFor !== ambient) {
      for (let hy = 0; hy < hh; hy++) paint(hy, 0, hw - 1);
      bare.set(pixels);
      bareFor = ambient;
    }
    from.fill(hw);
    to.fill(-1);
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
        // de cada fila, solo lo que entra en el círculo
        const half = r2 - dy * dy;
        if (half <= 0) continue;
        const reach = Math.sqrt(half) + 1;
        const a = Math.max(x0, Math.floor(lx - reach));
        const b = Math.min(x1, Math.ceil(lx + reach));
        if (a < from[y]) from[y] = a;
        if (b > to[y]) to[y] = b;
        for (let x = a, i = y * hw + a; x <= b; x++, i++) {
          const dx = x + 0.5 - lx;
          const d2 = dx * dx + dy * dy;
          if (d2 >= r2) continue;
          const v = Math.min(1, L.a * (1 - d2 / r2));
          keep[i] *= 1 - v;
          if (v > best[i]) {
            best[i] = v;
            tint[i] = ti;
          }
        }
      }
    }
    // se parte de la oscuridad pelada y se rehace lo que alguna luz tocó
    pixels.set(bare);
    for (let hy = 0; hy < hh; hy++) if (from[hy] <= to[hy]) paint(hy, from[hy], to[hy]);
    ctx.putImageData(img!, 0, 0);
    return canvas;
  }

  return { resize, render };
}
