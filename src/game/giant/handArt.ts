import { bar, box, disc, forge, moss, type Metal } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";

/**
 * Las manos del guardián y sus extensores, armadas con el mismo taller que el resto de la chatarra.
 * Cada postura es un dibujo quieto con su punto de apoyo; moverlas es cambiar de una a otra.
 */

type G = CanvasRenderingContext2D;

export const STEEL: Metal = [PAL.metalLight, PAL.metal, PAL.metalDark];
export const SHADE: Metal = [PAL.metal, PAL.metalDark, PAL.stoneDark];
export const RUST: Metal = [PAL.copper, PAL.rustLight, PAL.rust];
export const HOLE: Metal = [PAL.night, PAL.night, PAL.void];

export type HandPose = "open" | "shut" | "stepA" | "stepB" | "fist" | "hook";
/** `ax`, `ay`: el punto de apoyo adentro del dibujo. `wx`, `wy`: la muñeca, desde ahí. `core`: su luz. */
type Art = { w: number; h: number; ax: number; ay: number; wx: number; wy: number; core: { x: number; y: number }; paint: (g: G) => void };

/** El núcleo en el dorso: el mismo ojo que tienen todas las máquinas de guardia. */
const socket = (g: G, x: number, y: number) => {
  disc(g, x, y, 5, RUST);
  disc(g, x, y, 3, HOLE);
};

/** Dedo acostado: falanges que se afinan, con la uña oscura. */
function finger(g: G, x: number, y: number, lens: number[], step: number, tall = 9) {
  let at = x;
  lens.forEach((len, i) => {
    const h = tall - i;
    box(g, at, y + Math.round(step * i), len, h, i === lens.length - 1 ? SHADE : STEEL, 0.05);
    if (i) dot(g, at, y + Math.round(step * i) + 2, PAL.rustLight, 1, h - 4);
    at += len - 1;
  });
}

/** El dorso: chapa grande, nudillos y puño de óxido. */
function back(g: G, x: number, y: number, w: number, h: number) {
  box(g, x, y, w, h, STEEL, 0.05);
  for (const [i, j] of [[3, 3], [w - 5, 3], [3, h - 5], [w - 5, h - 5]]) dot(g, x + i, y + j, PAL.metalDark, 2, 2);
}

const open = (spread: number, short: number) => (g: G) => {
  // pulgar, atrás
  box(g, 18, 6, 12, 10, SHADE, 0.05);
  box(g, 27, 3 + short, 11 - short, 8, SHADE, 0.05);
  finger(g, 36, 13, [12, 10 - short, 8 - short], -spread);
  finger(g, 36, 34, [11, 8 - short, 7 - short], spread * 1.3, 8);
  finger(g, 37, 20, [13, 11 - short, 9 - short], -spread * 0.3);
  finger(g, 37, 27, [12, 11 - short, 9 - short], spread * 0.5);
  back(g, 13, 12, 25, 29);
  box(g, 7, 15, 8, 23, RUST, 0.08);
  box(g, 2, 18, 7, 17, SHADE);
  socket(g, 25, 25);
  moss(g, 15, 13, 9);
};

/** Parada sobre los dedos, como una araña. `k` adelanta unos y atrasa otros. */
const step = (k: number) => (g: G) => {
  const y = 44;
  // los dos de atrás
  for (const [hip, foot] of [[19, 14 - k], [38, 46 + k]]) {
    bar(g, hip, 20, foot, 30, 5, SHADE);
    box(g, foot - 1, 29, 7, 15, SHADE);
  }
  for (const [hip, foot] of [[14, 6 + k], [26, 24 - k], [36, 37 + k]]) {
    box(g, hip - 1, 18, 10, 10, STEEL, 0.05);
    bar(g, hip + 1, 24, foot + 1, 30, 5, STEEL);
    box(g, foot, 29, 8, 9, STEEL, 0.05);
    box(g, foot + 1, 36, 6, y - 36, SHADE);
    dot(g, foot + 2, 29, PAL.rustLight, 4, 1);
  }
  back(g, 11, 5, 34, 18);
  box(g, 5, 7, 8, 14, RUST, 0.08);
  box(g, 0, 9, 7, 10, SHADE);
  // pulgar levantado: busca
  box(g, 43, 8, 9, 8, STEEL, 0.05);
  box(g, 50, 5 - k, 8, 7, SHADE);
  socket(g, 28, 14);
  moss(g, 14, 6, 10);
};

const fist = (g: G) => {
  box(g, 14, 0, 14, 6, SHADE);
  box(g, 9, 4, 24, 8, RUST, 0.08);
  back(g, 2, 10, 38, 20);
  for (let i = 0; i < 4; i++) {
    box(g, 2 + i * 9, 26, 11, 11, STEEL, 0.05);
    box(g, 2 + i * 9, 35, 11, 9, SHADE, 0.05);
    dot(g, 4 + i * 9, 35, PAL.rustLight, 7, 1);
  }
  box(g, 37, 18, 7, 16, SHADE);
  socket(g, 21, 20);
  moss(g, 11, 5, 8);
};

/** Agarrada del borde: los dedos arriba, el dorso colgando del otro lado. */
const hook = (g: G) => {
  for (const [dx, dy, m] of [[3, 0, SHADE], [0, 3, STEEL]] as const) {
    box(g, 12 + dx, dy, 16, 9, m, 0.05);
    box(g, 5 + dx, dy + 2, 9, 8, m, 0.05);
    box(g, dx, dy + 5, 7, 6, SHADE);
    dot(g, 13 + dx, dy + 2, PAL.rustLight, 1, 5);
  }
  back(g, 22, 4, 20, 27);
  box(g, 23, 29, 18, 7, RUST, 0.08);
  box(g, 26, 34, 12, 6, SHADE);
  socket(g, 32, 17);
};

const ART: Record<HandPose, Art> = {
  open: { w: 70, h: 46, ax: 60, ay: 26, wx: -56, wy: 0, core: { x: 25, y: 25 }, paint: open(2.2, 0) },
  shut: { w: 70, h: 46, ax: 54, ay: 26, wx: -50, wy: 0, core: { x: 25, y: 25 }, paint: open(-1.6, 3) },
  stepA: { w: 60, h: 46, ax: 30, ay: 44, wx: -27, wy: -30, core: { x: 28, y: 14 }, paint: step(0) },
  stepB: { w: 60, h: 46, ax: 30, ay: 44, wx: -27, wy: -30, core: { x: 28, y: 14 }, paint: step(3) },
  fist: { w: 46, h: 45, ax: 21, ay: 44, wx: 0, wy: -42, core: { x: 21, y: 20 }, paint: fist },
  hook: { w: 44, h: 42, ax: 21, ay: 12, wx: 11, wy: 26, core: { x: 32, y: 17 }, paint: hook },
};

const baked = new Map<HandPose, Sprite>();
const artOf = (p: HandPose): Sprite => {
  let s = baked.get(p);
  if (!s) baked.set(p, (s = forge(ART[p].w, ART[p].h, ART[p].paint)));
  return s;
};

/** Cuartos de vuelta en el sentido del reloj, y si va espejada. Así los píxeles quedan enteros. */
export type Turn = { quarters: 0 | 1 | 2 | 3; flip: boolean };
export const UPRIGHT: Turn = { quarters: 0, flip: false };

function turned(x: number, y: number, { quarters, flip }: Turn) {
  let [a, b] = [flip ? -x : x, y];
  for (let i = 0; i < quarters; i++) [a, b] = [-b, a];
  return { x: a, y: b };
}

export const wristOf = (p: HandPose, turn: Turn = UPRIGHT) => turned(ART[p].wx, ART[p].wy, turn);
export const coreOf = (p: HandPose, turn: Turn = UPRIGHT) => turned(ART[p].core.x - ART[p].ax, ART[p].core.y - ART[p].ay, turn);

export function drawHand(g: G, p: HandPose, x: number, y: number, turn: Turn = UPRIGHT) {
  const a = ART[p];
  const s = artOf(p);
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.rotate((turn.quarters * Math.PI) / 2);
  g.drawImage(turn.flip ? s.left : s.right, turn.flip ? a.ax - a.w : -a.ax, -a.ay);
  g.restore();
}

export function drawCore(g: G, x: number, y: number, light: number, t: number) {
  if (light <= 0.05 || (light < 0.4 && Math.sin(t * 31) > light * 2)) return;
  dot(g, x - 2, y - 1, PAL.rose, 4, 3);
  dot(g, x - 1, y - 2, PAL.rose, 2, 5);
  dot(g, x - 1, y - 1, PAL.bone);
}

/**
 * Extensor: tramos que salen uno de adentro del otro, con las mismas franjas que el vástago de las
 * prensas. `a` es la raíz, donde es más grueso.
 */
export function drawReach(g: G, a: { x: number; y: number }, b: { x: number; y: number }, sag = 0) {
  const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y)));
  const flat = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
  const at = (i: number) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n - Math.sin((i / n) * Math.PI) * sag });
  // cable que cuelga suelto por debajo
  for (let i = 0; i <= n; i += 1) dot(g, at(i).x, at(i).y + 5 + Math.sin((i / n) * Math.PI * 3) ** 2 * 6, i % 9 ? PAL.stoneDark : PAL.roseDark, 1, 2);
  const slab = (i: number, r: number, c: string, off = -r) => (flat ? dot(g, at(i).x, at(i).y + off, c, 1, r * 2 + 1) : dot(g, at(i).x + off, at(i).y, c, r * 2 + 1, 1));
  const line = (i: number, off: number, c: string) => (flat ? dot(g, at(i).x, at(i).y + off, c) : dot(g, at(i).x + off, at(i).y, c));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const r = k < 0.34 ? 5 : k < 0.68 ? 4 : 3;
    slab(i, r, PAL.void);
    const band = i % 8 < 4;
    slab(i, r - 1, band ? PAL.metal : PAL.metalDark);
    line(i, -r + 1, band ? PAL.metalLight : PAL.metal);
    line(i, r - 1, PAL.stoneDark);
    // anillo donde sale el tramo siguiente
    if (Math.abs(k - 0.34) * n < 2 || Math.abs(k - 0.68) * n < 2) {
      slab(i, r + 1, PAL.void);
      slab(i, r, PAL.rustLight);
    }
  }
}
