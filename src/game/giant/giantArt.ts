import { dot, rand } from "@/game/decor/kit";
import { COPPER, DARK, HULL, forge, type Forge, type Ramp } from "@/game/forge";
import { NEON, PAL } from "@/game/palette";

/**
 * El guardián de la nave: enorme, quemado por la caída, con un brazo entero y otro arrancado. Cada
 * miembro se hornea en varias inclinaciones, así gira sin que se rompan los píxeles.
 */

type G = CanvasRenderingContext2D;
type Point = { x: number; y: number };

/** Chapa quemada: los azules de la ciudad, con óxido en las sombras. */
const BURNT: Ramp = ["#0b0a14", "#17152a", "#262844", "#39436b", "#5a6a94", PAL.hullEdge];

const TURNS = 48;
const TAU = Math.PI * 2;

// ---------- miembros ----------
type LimbSpec = { len: number; draw: (f: Forge, at: (along: number, side?: number) => [number, number]) => void };
const LIMBS = {
  thigh: { len: 34, draw: (f, at) => {
    f.tube(at(0), at(34), 9, 7.5, BURNT);
    f.tube(at(9), at(24), 5, 4, DARK);
    f.ball(...at(34), 7, COPPER);
  } },
  shin: { len: 38, draw: (f, at) => {
    f.tube(at(2), at(34), 6, 11, BURNT);
    f.tube(at(10), at(13), 8.6, 9, COPPER);
    f.tube(at(26), at(29), 10.6, 11, COPPER);
    f.ball(...at(0), 5.5, DARK);
  } },
  upper: { len: 40, draw: (f, at) => {
    f.tube(at(0), at(40), 8, 7, DARK);
    f.tube(at(4), at(30), 10, 8.5, BURNT);
    f.tube(at(30), at(33), 9.4, 9.4, COPPER);
    f.ball(...at(40), 7, COPPER);
  } },
  fore: { len: 44, draw: (f, at) => {
    f.tube(at(0), at(40), 6.5, 12, BURNT);
    f.tube(at(16), at(19), 9.8, 10, COPPER);
    f.tube(at(34), at(40), 13, 13, DARK);
    // pistón
    f.tube(at(4, -8), at(30, -11), 2, 2, COPPER);
  } },
} satisfies Record<string, LimbSpec>;
export type LimbKind = keyof typeof LIMBS;
export const LEN = { thigh: LIMBS.thigh.len, shin: LIMBS.shin.len, upper: LIMBS.upper.len, fore: LIMBS.fore.len };

const limbs = new Map<string, HTMLCanvasElement>();
/** `back`: está del otro lado del cuerpo, más oscuro. */
function limb(kind: LimbKind, turn: number, back: boolean): HTMLCanvasElement {
  const key = `${kind}${turn}${back}`;
  let c = limbs.get(key);
  if (!c) {
    const { len, draw } = LIMBS[kind];
    const half = len + 16;
    const a = (turn / TURNS) * TAU;
    c = forge(half * 2, half * 2, (f) => draw(f, (along, side = 0) => [half + Math.cos(a) * along - Math.sin(a) * side, half + Math.sin(a) * along + Math.cos(a) * side]));
    if (back) shadeOver(c, 0.45);
    limbs.set(key, c);
  }
  return c;
}

function shadeOver(c: HTMLCanvasElement, amount: number) {
  const g = c.getContext("2d")!;
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = amount;
  dot(g, 0, 0, PAL.hullVoid, c.width, c.height);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
}

/** Dibuja un miembro desde `a`, apuntando a `b`. */
export function drawLimb(g: G, kind: LimbKind, a: Point, b: Point, back = false) {
  const turn = ((Math.round((Math.atan2(b.y - a.y, b.x - a.x) / TAU) * TURNS) % TURNS) + TURNS) % TURNS;
  const c = limb(kind, turn, back);
  g.drawImage(c, Math.round(a.x - c.width / 2), Math.round(a.y - c.height / 2));
}

/** Dónde queda la articulación de dos huesos que van de `a` a `b`. `side` dice para dónde se dobla. */
export function bendAt(a: Point, b: Point, l0: number, l1: number, side: 1 | -1): { joint: Point; end: Point } {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const far = Math.max(0.01, Math.hypot(dx, dy));
  const d = Math.max(Math.abs(l0 - l1) + 0.5, Math.min(l0 + l1 - 0.5, far));
  const [ux, uy] = [dx / far, dy / far];
  const along = (l0 * l0 - l1 * l1 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, l0 * l0 - along * along)) * side;
  return { joint: { x: a.x + ux * along - uy * out, y: a.y + uy * along + ux * out }, end: { x: a.x + ux * d, y: a.y + uy * d } };
}

// ---------- cuerpo ----------
export const TORSO = { w: 104, h: 84, cx: 50, cy: 46 };
let torso: HTMLCanvasElement | null = null;
const body = () => (torso ??= forge(TORSO.w, TORSO.h, (f) => {
  const { cx, cy } = TORSO;
  // cintura
  f.drum(cx, cy + 14, 30, 24, 16, DARK);
  for (let i = 0; i < 3; i++) f.drum(cx, cy + 15 + i * 5, 32 - i * 2, 31 - i * 2, 3, COPPER);
  f.plate([[cx - 20, cy + 27], [cx + 20, cy + 27], [cx + 14, cy + 36], [cx - 14, cy + 36]], BURNT, 0.4);
  // tórax: un casco de nave
  f.plate([[cx - 36, cy - 26], [cx + 30, cy - 30], [cx + 40, cy - 12], [cx + 26, cy + 16], [cx - 24, cy + 16], [cx - 40, cy - 8]], BURNT, 0.46);
  f.plate([[cx - 36, cy - 26], [cx + 30, cy - 30], [cx + 33, cy - 22], [cx - 38, cy - 17]], BURNT, 0.72);
  f.plate([[cx - 24, cy + 16], [cx + 26, cy + 16], [cx + 31, cy + 5], [cx - 31, cy + 5]], BURNT, 0.24);
  // hombreras
  f.ball(cx - 38, cy - 18, 14, BURNT);
  f.ring(cx - 38, cy - 18, 9, 1.6, COPPER);
  f.ball(cx + 34, cy - 20, 16, BURNT);
  f.ring(cx + 34, cy - 20, 10, 2, COPPER);
  // horno del pecho
  f.ring(cx + 4, cy - 6, 12, 3.4, COPPER);
  f.cut(cx + 4, cy - 6, 9);
  // chapas rotas y remaches
  for (let i = 0; i < 9; i++) f.dot(cx - 30 + i * 7, cy - 20 - i * 0.4, PAL.hullEdge);
  for (const [x, y, n] of [[cx - 26, cy + 2, 9], [cx + 18, cy + 8, 7], [cx - 14, cy - 13, 6]] as const) for (let i = 0; i < n; i++) f.dot(x + i, y + Math.round(Math.sin(i * 1.9) * 1.6), PAL.void, 1, 2);
  for (let i = 0; i < 26; i++) f.dot(cx - 34 + rand(i) * 64, cy - 8 + rand(i + 40) * 20, rand(i + 9) > 0.5 ? PAL.rust : PAL.emberDeep, 1 + Math.floor(rand(i + 3) * 3), 1);
}));

export const HEAD = { w: 58, h: 46, cx: 26, cy: 28 };
const heads: Partial<Record<"on" | "off", HTMLCanvasElement>> = {};
const head = (on: boolean) => (heads[on ? "on" : "off"] ??= forge(HEAD.w, HEAD.h, (f) => {
  const { cx, cy } = HEAD;
  f.drum(cx - 2, cy + 8, 12, 16, 8, DARK);
  // antenas dobladas, como cuernos
  f.tube([cx - 9, cy - 10], [cx - 15, cy - 20], 2.4, 1.4, COPPER);
  f.tube([cx - 15, cy - 20], [cx - 12, cy - 26], 1.4, 0.8, COPPER);
  f.tube([cx + 8, cy - 11], [cx + 13, cy - 17], 2.4, 1.6, COPPER);
  // cráneo y visera
  f.plate([[cx - 16, cy - 9], [cx - 8, cy - 14], [cx + 12, cy - 13], [cx + 21, cy - 5], [cx + 22, cy + 3], [cx + 12, cy + 9], [cx - 12, cy + 9], [cx - 18, cy + 1]], BURNT, 0.5);
  f.plate([[cx - 16, cy - 9], [cx - 8, cy - 14], [cx + 12, cy - 13], [cx + 21, cy - 5], [cx - 17, cy - 3]], BURNT, 0.72);
  f.plate([[cx - 6, cy - 5], [cx + 23, cy - 3], [cx + 22, cy + 3], [cx - 6, cy + 2]], ["#05040a", "#0a0710", "#0d0913", "#120b18"], 0.4);
  // mandíbula
  f.plate([[cx - 4, cy + 5], [cx + 18, cy + 5], [cx + 13, cy + 13], [cx - 1, cy + 13]], DARK, 0.5);
  for (let i = 0; i < 5; i++) f.dot(cx + i * 4, cy + 6, PAL.hullEdge, 1, 3);
  f.dot(cx - 12, cy - 1, PAL.void, 3, 1);
  f.dot(cx - 11, cy + 1, PAL.void, 4, 1);
  if (!on) f.dot(cx + 2, cy - 1, PAL.roseDark, 3, 1);
}));

/** El ojo y el horno: lo único que se ve en la oscuridad. */
export function drawEye(g: G, x: number, y: number, light: number, lookX: number, t: number) {
  if (light <= 0.02) return;
  const [ex, ey] = [Math.round(x + 7 + lookX * 5), Math.round(y - 2)];
  const flick = light < 0.6 && Math.floor(t * 14) % 3 === 0;
  if (flick) return;
  dot(g, ex - 5, ey, NEON.rose[0], 13, 3);
  dot(g, ex - 3, ey, PAL.rose, 9, 3);
  dot(g, ex - 1, ey, light > 0.6 ? PAL.bone : PAL.rose, 4, 2);
  // estela
  for (let i = 1; i < 5; i++) dot(g, ex - 5 - i * 3, ey + 1, i % 2 ? PAL.roseDark : PAL.rose, 2, 1);
}

export function drawFurnace(g: G, x: number, y: number, light: number, t: number) {
  const [cx, cy, r] = [Math.round(x + 4), Math.round(y - 6), 9];
  for (let j = -r; j <= r; j++) {
    const half = Math.floor(Math.sqrt(r * r - j * j));
    const heat = light * (0.75 + Math.sin(t * 9 + j * 0.7) * 0.25);
    dot(g, cx - half, cy + j, heat > 0.75 ? PAL.emberLight : heat > 0.45 ? PAL.ember : heat > 0.15 ? PAL.emberDark : "#150a10", half * 2 + 1, 1);
  }
  if (light > 0.4) for (let i = 0; i < 3; i++) dot(g, cx - 5 + i * 5, cy - 8 + ((t * 12 + i * 5) % 14), PAL.emberHot, 2, 1);
}

export function drawBody(g: G, x: number, y: number, light: number, t: number) {
  drawFurnace(g, x, y, light, t);
  g.drawImage(body(), Math.round(x) - TORSO.cx, Math.round(y) - TORSO.cy);
  // rejas del horno
  for (let i = -1; i <= 1; i++) dot(g, x + 3 + i * 6, y - 14, PAL.void, 2, 17);
}

export function drawSkull(g: G, x: number, y: number, light: number, lookX: number, t: number) {
  g.drawImage(head(light > 0.02), Math.round(x) - HEAD.cx, Math.round(y) - HEAD.cy);
  drawEye(g, x, y, light, lookX, t);
}

// ---------- mano ----------
const HAND = 44;
const hands = new Map<string, HTMLCanvasElement>();
/** `grip`: 0 abierta, 1 cerrada. Mira para la derecha. */
export function drawHand(g: G, x: number, y: number, grip: number, down = false, back = false) {
  const key = `${grip > 0.5}${down}${back}`;
  let c = hands.get(key);
  if (!c) {
    c = forge(HAND, HAND, (f) => {
      const m = HAND / 2;
      const turn = (px: number, py: number): [number, number] => (down ? [m - py, m + px] : [m + px, m + py]);
      if (grip > 0.5) {
        f.ball(...turn(5, 0), 12, BURNT);
        for (let i = -1; i <= 1; i++) f.ball(...turn(14, i * 7.4), 4.6, i ? BURNT : HULL);
        f.tube(turn(4, 10), turn(13, 11), 4, 3.4, COPPER);
      } else {
        f.ball(...turn(0, 0), 9, BURNT);
        for (const s of [-1, 0, 1]) {
          f.tube(turn(5, s * 6), turn(13, s * 9), 3.6, 3, BURNT);
          f.tube(turn(13, s * 9), turn(20, s * 6), 3, 1.6, COPPER);
        }
        f.tube(turn(-1, 8), turn(6, 15), 3.6, 2, COPPER);
      }
    });
    if (back) shadeOver(c, 0.45);
    hands.set(key, c);
  }
  g.drawImage(c, Math.round(x - HAND / 2), Math.round(y - HAND / 2));
}

let foot: HTMLCanvasElement | null = null;
export function drawFoot(g: G, x: number, y: number, back = false) {
  foot ??= forge(44, 20, (f) => {
    f.plate([[4, 17], [38, 17], [41, 11], [30, 4], [12, 3], [5, 9]], BURNT, 0.46);
    f.plate([[12, 3], [30, 4], [27, 9], [10, 9]], BURNT, 0.72);
    for (let i = 0; i < 3; i++) f.tube([28 + i * 4, 9 + i], [31 + i * 4, 16], 2, 2, COPPER);
  });
  if (back) g.globalAlpha = 0.8;
  g.drawImage(foot, Math.round(x - 20), Math.round(y - 14));
  g.globalAlpha = 1;
}

/** Tramo del brazo que se estira. */
let link: HTMLCanvasElement | null = null;
export function drawReach(g: G, from: Point, to: Point) {
  link ??= forge(20, 20, (f) => {
    f.ball(10, 10, 7, DARK);
    f.ring(10, 10, 7, 1.6, COPPER);
  });
  const n = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 9));
  for (let i = 0; i <= n; i++) g.drawImage(link, Math.round(from.x + ((to.x - from.x) * i) / n - 10), Math.round(from.y + ((to.y - from.y) * i) / n - 10));
}

/** El brazo que perdió: cables y chispas. */
export function drawStump(g: G, x: number, y: number, t: number, swing: number) {
  drawLimb(g, "upper", { x, y }, { x: x - 6 + swing * 3, y: y + 40 }, true);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 16 + i * 3; j++) dot(g, x - 12 + i * 4 + Math.sin(j * 0.25 + t * 5 + i) * 2 + swing * j * 0.12, y + 42 + j, i % 2 ? PAL.rust : PAL.metalDark);
  if (Math.sin(t * 17) > 0.6) for (let i = 0; i < 5; i++) dot(g, x - 8 + (rand(i + Math.floor(t * 20)) - 0.5) * 20, y + 58 + rand(i + Math.floor(t * 20) + 7) * 14, i % 2 ? PAL.sparkLight : PAL.bone);
}
