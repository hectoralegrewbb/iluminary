/**
 * Agranda un dibujo chico sin que queden cuadrados: en cada pasada las diagonales se rellenan mirando a
 * los vecinos (EPX), así un sprite de 14 píxeles sirve para un primer plano y sigue siendo pixel art.
 */

type Bits = { w: number; h: number; d: Uint32Array };

function twice({ w, h, d }: Bits): Bits {
  const out = new Uint32Array(w * h * 4);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = at(x, y);
      const [a, b, c, e] = [at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)];
      const o = y * 2 * w * 2 + x * 2;
      out[o] = c === a && c !== e && a !== b ? a : p;
      out[o + 1] = a === b && a !== c && b !== e ? b : p;
      out[o + w * 2] = e === c && e !== b && c !== a ? c : p;
      out[o + w * 2 + 1] = b === e && b !== a && e !== c ? b : p;
    }
  }
  return { w: w * 2, h: h * 2, d: out };
}

function thrice({ w, h, d }: Bits): Bits {
  const out = new Uint32Array(w * h * 9);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  const W = w * 3;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [A, B, C, D, E, F, G, H, I] = [at(x - 1, y - 1), at(x, y - 1), at(x + 1, y - 1), at(x - 1, y), at(x, y), at(x + 1, y), at(x - 1, y + 1), at(x, y + 1), at(x + 1, y + 1)];
      const cell = [E, E, E, E, E, E, E, E, E];
      if (D === B && D !== H && B !== F) cell[0] = D;
      if ((D === B && D !== H && B !== F && E !== C) || (B === F && B !== D && F !== H && E !== A)) cell[1] = B;
      if (B === F && B !== D && F !== H) cell[2] = F;
      if ((H === D && H !== F && D !== B && E !== A) || (D === B && D !== H && B !== F && E !== G)) cell[3] = D;
      if ((B === F && B !== D && F !== H && E !== I) || (F === H && F !== B && H !== D && E !== C)) cell[5] = F;
      if (H === D && H !== F && D !== B) cell[6] = D;
      if ((F === H && F !== B && H !== D && E !== G) || (H === D && H !== F && D !== B && E !== I)) cell[7] = H;
      if (F === H && F !== B && H !== D) cell[8] = F;
      for (let k = 0; k < 9; k++) out[(y * 3 + Math.floor(k / 3)) * W + x * 3 + (k % 3)] = cell[k];
    }
  }
  return { w: W, h: h * 3, d: out };
}

/** `steps`: por cuánto en cada pasada, por ejemplo [3, 2] para seis veces. */
export function enlarge(src: HTMLCanvasElement, steps: (2 | 3)[]): HTMLCanvasElement {
  const data = src.getContext("2d")!.getImageData(0, 0, src.width, src.height);
  let bits: Bits = { w: src.width, h: src.height, d: new Uint32Array(data.data.buffer) };
  for (const s of steps) bits = s === 2 ? twice(bits) : thrice(bits);
  const c = document.createElement("canvas");
  c.width = bits.w;
  c.height = bits.h;
  c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(bits.d.buffer as ArrayBuffer), bits.w, bits.h), 0, 0);
  return c;
}

const MANY = 40;
const cache = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
/** Lo mismo, guardado: para dibujos que no cambian. */
export function enlarged(src: HTMLCanvasElement, steps: (2 | 3)[]): HTMLCanvasElement {
  const own = cache.get(src) ?? new Map<string, HTMLCanvasElement>();
  cache.set(src, own);
  const key = steps.join();
  let c = own.get(key);
  if (!c) {
    if (own.size > MANY) own.clear();
    own.set(key, (c = enlarge(src, steps)));
  }
  return c;
}
