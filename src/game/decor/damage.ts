import { dot } from "@/game/decor/kit";
import type { Prop } from "@/game/decor/kit";
import { keptCanvas } from "@/game/keptCanvas";
import { PAL } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";

/**
 * De qué está hecho lo rígido y qué pierde con los golpes. El metal no se dobla: se rompe. Acá están
 * los datos y el dibujo; cuándo se golpea lo decide nature/knocks.ts.
 */

export type Stuff = "electric" | "metal" | "wood" | "cloth" | "stone";
/** Recorte del dibujo sin espejar: x, y, ancho, alto. */
type Cut = [number, number, number, number];
type Toughness = { stuff: Stuff; /** Partes que se le desprenden, en orden. */ parts?: Cut[]; /** Lo que se le cae sin romperse, y cuántos. */ spills?: { item: Item; n: number }; /** Letras que se le queman. */ letters?: number };
export type Item = "envelope" | "can" | "paper" | "letter";

export const TOUGH: Partial<Record<Prop["kind"], Toughness>> = {
  // escombros
  traffic: { stuff: "electric", parts: [[6, 10, 3, 5], [0, 0, 3, 5], [6, 0, 3, 4]] },
  tv: { stuff: "electric", parts: [[1, 0, 6, 3], [7, 0, 6, 3], [10, 5, 4, 5]] },
  antenna: { stuff: "electric", parts: [[8, 2, 6, 1], [1, 4, 6, 1], [8, 6, 5, 3]] },
  neon: { stuff: "electric", letters: 3 },
  brokenNeon: { stuff: "electric", spills: { item: "letter", n: 2 } },
  generator: { stuff: "electric", parts: [[6, 0, 4, 6], [31, 8, 5, 5]] },
  vending: { stuff: "electric", spills: { item: "can", n: 4 } },
  screens: { stuff: "electric", parts: [[16, 0, 5, 5], [0, 10, 5, 4]] },
  fallen: { stuff: "electric" },
  car: { stuff: "metal", parts: [[0, 6, 4, 4], [27, 6, 3, 4], [18, 0, 5, 2]] },
  sign: { stuff: "metal", parts: [[9, 4, 4, 4], [0, 0, 4, 3]] },
  barrel: { stuff: "metal", parts: [[6, 0, 4, 3], [0, 0, 4, 2]] },
  mailbox: { stuff: "metal", spills: { item: "envelope", n: 5 } },
  gears: { stuff: "metal", parts: [[27, 12, 5, 7]] },
  walker: { stuff: "metal", parts: [[25, 2, 8, 5], [58, 29, 7, 6]] },
  digger: { stuff: "metal", parts: [[49, 26, 5, 3], [55, 25, 6, 4]] },
  helmet: { stuff: "metal" },
  bench: { stuff: "wood", parts: [[13, 5, 8, 3], [0, 0, 7, 3]] },
  billboard: { stuff: "wood", spills: { item: "paper", n: 4 } },
  rubble: { stuff: "stone" },
  teddy: { stuff: "cloth" },
  // avenida
  bus: { stuff: "metal" },
  busstop: { stuff: "metal" },
  newsstand: { stuff: "wood", spills: { item: "paper", n: 5 } },
  lamppost: { stuff: "electric" },
  phone: { stuff: "electric" },
  streetclock: { stuff: "metal" },
  // subterráneo, edificios y cima
  wagon: { stuff: "metal" },
  turnstile: { stuff: "metal" },
  booth: { stuff: "metal", spills: { item: "paper", n: 4 } },
  netmap: { stuff: "metal" },
  signal: { stuff: "electric" },
  desk: { stuff: "wood", spills: { item: "paper", n: 4 } },
  files: { stuff: "metal", spills: { item: "paper", n: 6 } },
  copier: { stuff: "electric", spills: { item: "paper", n: 5 } },
  cooler: { stuff: "metal" },
  lift: { stuff: "metal" },
  watertank: { stuff: "wood" },
  dish: { stuff: "metal" },
  vent: { stuff: "metal" },
  dovecote: { stuff: "wood" },
  chimney: { stuff: "stone" },
  // ciudad
  console: { stuff: "electric" },
  arm: { stuff: "electric" },
  rack: { stuff: "electric" },
  holo: { stuff: "electric" },
  // bosque
  radio: { stuff: "electric" },
  tent: { stuff: "cloth" },
  backpack: { stuff: "cloth" },
};

/** Cuántas veces puede perder algo antes de quedar pelado. */
export function limitOf(p: Prop): number {
  const t = TOUGH[p.kind];
  return t?.parts?.length ?? t?.spills?.n ?? t?.letters ?? 0;
}

const newCanvas = (w: number, h: number) => {
  const c = keptCanvas();
  c.width = w;
  c.height = h;
  return c;
};

const cache = new Map<string, Sprite>();
const mirrored = (cut: Cut, w: number): Cut => [w - cut[0] - cut[2], cut[1], cut[2], cut[3]];

/** El dibujo sin las partes que ya perdió, con el borde quebrado. */
export function torn(p: Prop, s: Sprite): Sprite {
  const parts = TOUGH[p.kind]?.parts;
  if (!parts || !p.lost) return s;
  const key = `${p.kind}:${p.lost}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const cutOut = (img: HTMLCanvasElement, flip: boolean) => {
    const c = newCanvas(s.w, s.h);
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    for (const part of parts.slice(0, p.lost)) {
      const [x, y, w, h] = flip ? mirrored(part, s.w) : part;
      for (let j = 0; j < h; j++) {
        // una mordida del lado del cuerpo; lo que asoma por arriba se corta parejo
        const edge = part[0] === 0 || part[0] + part[2] === s.w;
        const bite = edge && w > 3 && j % 2 ? 1 : 0;
        const inner = flip ? x + (part[0] > s.w / 2 ? 0 : bite) : x + (part[0] > s.w / 2 ? bite : 0);
        g.clearRect(inner, y + j, w - bite, 1);
      }
    }
    return c;
  };
  const out: Sprite = { right: cutOut(s.right, false), left: cutOut(s.left, true), w: s.w, h: s.h };
  cache.set(key, out);
  return out;
}

const ITEMS: Record<Exclude<Item, "letter">, (g: CanvasRenderingContext2D, n: number) => [number, number]> = {
  envelope: (g) => {
    dot(g, 0, 0, PAL.bone, 6, 4);
    dot(g, 0, 0, PAL.ash, 6, 1);
    dot(g, 2, 1, PAL.ash, 2, 1);
    dot(g, 4, 3, PAL.rose);
    return [6, 4];
  },
  can: (g, n) => {
    const [body, dark] = [[PAL.spark, PAL.sparkDark], [PAL.gold, PAL.goldDark], [PAL.leaf, PAL.moss]][n % 3];
    dot(g, 0, 0, body, 3, 4);
    dot(g, 2, 0, dark, 1, 4);
    dot(g, 0, 0, PAL.metalLight, 3, 1);
    return [3, 4];
  },
  paper: (g) => {
    dot(g, 0, 0, PAL.ash, 5, 3);
    dot(g, 1, 1, PAL.ashDark, 3, 1);
    return [5, 3];
  },
};

/** El pedazo que se desprende: su dibujo y desde dónde sale, medido desde el apoyo. */
export function pieceOf(p: Prop, s: Sprite | null, n: number, letter: (p: Prop, n: number) => HTMLCanvasElement | null): { img: HTMLCanvasElement; dx: number; dy: number } | null {
  const t = TOUGH[p.kind];
  if (t?.parts && s) {
    const [x, y, w, h] = p.flip ? mirrored(t.parts[n], s.w) : t.parts[n];
    const img = newCanvas(w, h);
    img.getContext("2d")!.drawImage(p.flip ? s.left : s.right, x, y, w, h, 0, 0, w, h);
    return { img, dx: x + w / 2 - s.w / 2, dy: y + h / 2 - s.h };
  }
  if (!t?.spills) return null;
  if (t.spills.item === "letter") {
    const img = letter(p, n);
    return img && { img, dx: 0, dy: (p.len ?? 1) * 8 + 8 };
  }
  const big = newCanvas(8, 8);
  const [w, h] = ITEMS[t.spills.item](big.getContext("2d")!, n);
  const img = newCanvas(w, h);
  img.getContext("2d")!.drawImage(big, 0, 0);
  return { img, dx: 0, dy: t.spills.item === "paper" ? -24 : -7 };
}
