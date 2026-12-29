import { dot, type Frame } from "@/game/decor/kit";
import type { Life } from "@/game/life";
import { T_EMPTY, T_SOLID, TILE, cellAt, type Grid } from "@/game/levelTypes";
import type { NatureEvent } from "@/game/nature/events";
import { PAL } from "@/game/palette";
import { HERO_H, HERO_W, type PhysEvent, type Player } from "@/game/player";

/**
 * Lianas: enredaderas largas de las que b10s se puede colgar. Se agarra en el aire sosteniendo arriba y
 * se suelta con salto, estallido o abajo. Es pesado: a la liana se le van las hojas, se estira y se corta.
 */

/** Desde este largo una enredadera es liana, en píxeles. */
export const LIANA = 14;
/** Segundos que aguanta el peso de b10s. */
export const HANGS = 1.15;
/** Lo que tarda en volver a crecer. */
const REGROWS = 5;
/** Desde qué parte del aguante avisa que se va. */
const WARNS = 0.5;
/** Lo que se estira justo antes de cortarse, en píxeles. */
const STRETCH = 4;
/** De los pies a la mano levantada, y del centro del cuerpo a esa mano. */
export const HAND = { up: 10, side: 4 };
/** Desde dónde la alcanza, contando desde la mano: estira más de lo que se ve. */
const REACH = { x: 9, up: 10, down: 9 };
/** Lo que queda pegado al techo después del corte, en parte del largo. */
const STUB = 0.12;
const GRAVITY = 320;
const DAMP = 1.1;
const PUSH = 170;
/** Lo más que se puede separar de la recta, en radianes. */
const WIDEST = 0.95;
/** Lo que b10s se queda en la mano al caer. */
const STRAND = { len: 20, life: 1.1 };

/** A qué altura del piso queda la punta: por arriba de la cabeza y al alcance de un salto. */
const TIP = { low: 36, high: 50 };
const LONGEST = 80;

/** Largo de la liana que crecería colgada de esa casilla, o 0 si no hay lugar. Siempre con piso firme abajo. */
export function lianaLength(grid: Grid, tx: number, ty: number, luck: number): number {
  let n = 0;
  while (ty + n < grid.h && cellAt(grid, tx, ty + n) === T_EMPTY) n++;
  const len = Math.round(n * TILE - TIP.low - luck * (TIP.high - TIP.low));
  return ty + n < grid.h && cellAt(grid, tx, ty + n) === T_SOLID && len >= LIANA + 4 && len <= LONGEST ? len : 0;
}

export type Grip = { liana: Life; side: 1 | -1; /** Largo de cuerda hasta la mano. */ rope: number; angle: number; spin: number; /** 0 a 1: en 1 se corta. */ load: number };
/** El pedazo que se cortó, todavía en la mano de b10s o cayendo. */
export type Strand = { x: number; y: number; vy: number; side: 1 | -1; held: boolean; life: number };
export type Lianas = { grip: Grip | null; strand: Strand | null };

export const noLianas = (): Lianas => ({ grip: null, strand: null });
const isLiana = (l: Life) => l.kind === "vine" && l.len >= LIANA;
const topX = (l: Life) => l.x;

/** Dónde queda el cuerpo si la mano está ahí. */
const bodyAt = (hand: { x: number; y: number }, side: number) => ({ x: hand.x - side * HAND.side - HERO_W / 2, y: hand.y + HAND.up - HERO_H });
const handAt = (l: Life, rope: number, angle: number) => ({ x: topX(l) + Math.sin(angle) * rope, y: l.y + Math.cos(angle) * rope });

function isFree(grid: Grid, x: number, y: number): boolean {
  for (let ty = Math.floor(y / TILE); ty <= Math.floor((y + HERO_H - 0.01) / TILE); ty++) {
    for (let tx = Math.floor(x / TILE); tx <= Math.floor((x + HERO_W - 0.01) / TILE); tx++) if (cellAt(grid, tx, ty) === T_SOLID) return false;
  }
  return true;
}

/** La liana que tiene a mano, si hay. */
function within(life: Life[], p: Player): Life | null {
  const x = p.x + HERO_W / 2;
  const hand = p.y + HERO_H - HAND.up;
  return life.find((l) => isLiana(l) && l.awake && l.grow >= 1 && Math.abs(topX(l) - x) < REACH.x && hand - REACH.up < l.y + l.len && hand + REACH.down > l.y) ?? null;
}

function grab(l: Life, p: Player, grid: Grid): Grip | null {
  const side = topX(l) < p.x + HERO_W / 2 ? -1 : 1;
  const rope = Math.max(6, Math.min(l.len - 2, p.y + HERO_H - HAND.up - l.y));
  const grip: Grip = { liana: l, side, rope, angle: 0, spin: Math.max(-4, Math.min(4, p.vx / Math.max(20, rope) / 1.6)), load: 0 };
  const to = bodyAt(handAt(l, rope, 0), side);
  return isFree(grid, to.x, to.y) ? grip : null;
}

/** El vaivén. Contra una pared rebota y se queda de este lado. */
function swing(g: Grip, p: Player, grid: Grid, moveX: number, dt: number) {
  const long = Math.max(18, g.rope + 8);
  g.spin += ((-GRAVITY * Math.sin(g.angle) + PUSH * moveX) / long - DAMP * g.spin) * dt;
  const next = Math.max(-WIDEST, Math.min(WIDEST, g.angle + g.spin * dt));
  const hand = handAt(g.liana, g.rope + g.load ** 2 * STRETCH, next);
  const to = bodyAt(hand, g.side);
  if (!isFree(grid, to.x, to.y)) {
    g.spin *= -0.3;
    return;
  }
  g.angle = next;
  // llega a su lugar en un par de cuadros, sin saltar de golpe
  p.x += (to.x - p.x) * Math.min(1, dt * 26);
  p.y += (to.y - p.y) * Math.min(1, dt * 26);
}

function stepStrand(n: Lianas, p: Player, dt: number) {
  const s = n.strand;
  if (!s) return;
  if (s.held && !p.grounded) {
    s.x = p.x + HERO_W / 2 + s.side * HAND.side;
    s.y = p.y + HERO_H - HAND.up;
    s.vy = p.vy;
  } else {
    s.held = false;
    s.vy = Math.min(90, s.vy + 260 * dt);
    s.y += s.vy * dt;
    s.life -= dt * 2.5;
  }
  if (s.life <= 0) n.strand = null;
}

/** `steer`: hacia dónde empuja el jugador; `y` es -1 si sostiene arriba. Va después de la física: mientras cuelga, manda la liana. */
export function stepLianas(n: Lianas, life: Life[], p: Player, moves: PhysEvent[], steer: { x: number; y: number }, grid: Grid, dt: number, ev: NatureEvent[]) {
  for (const l of life) if (l.cut > 0 && (l.cut -= dt) > 0) l.grow = STUB;
  stepStrand(n, p, dt);

  if (!n.grip) {
    if (p.grounded || p.dashT > 0) return;
    const l = within(life, p);
    if (!l) return;
    if (steer.y >= 0) return void ev.push({ type: "brush", x: topX(l), y: l.y + l.len, power: 0 });
    // recién saltó o la soltó: no se vuelve a agarrar en el mismo movimiento
    if (moves.length || l.cool > 0) return;
    n.grip = grab(l, p, grid);
    if (n.grip) ev.push({ type: "grab", x: topX(l), y: l.y + n.grip.rope, power: 1 });
  }
  const g = n.grip;
  if (!g) return;
  const l = g.liana;
  const hand = handAt(l, g.rope, g.angle);
  const off = moves.some((e) => e.type === "jump" || e.type === "djump" || e.type === "walljump" || e.type === "dash");
  const lost = Math.hypot(p.x + HERO_W / 2 - hand.x, p.y + HERO_H - HAND.up - hand.y) > 26;
  if (off || lost || steer.y > 0) {
    n.grip = null;
    l.cool = 0.35;
    return;
  }
  const before = g.load;
  g.load += dt / HANGS;
  if (before < WARNS && g.load >= WARNS) ev.push({ type: "leaves", x: hand.x, y: l.y + 3, power: 0.7 });
  swing(g, p, grid, steer.x, dt);
  // el impulso del vaivén le queda al soltarse, y desde acá se puede saltar
  Object.assign(p, { vx: g.spin * g.rope * Math.cos(g.angle), vy: 0, grounded: false, sliding: false, coyote: 0.05, airT: 0, rideId: null } satisfies Partial<Player>);
  if (g.load < 1) return;
  Object.assign(l, { cut: REGROWS, grow: STUB, bend: 0, vel: 0 });
  p.coyote = 0;
  n.grip = null;
  n.strand = { x: hand.x, y: hand.y, vy: 0, side: g.side, held: true, life: STRAND.life };
  ev.push({ type: "cut", x: l.x, y: l.y + 3, power: 1 });
}

const leafed = (f: Frame, x: number, y: number, i: number) => {
  dot(f.g, x, y, i % 4 ? PAL.moss : PAL.mossLight, 2, 1);
  if (i % 5 === 2) dot(f.g, x + (i % 2 ? 2 : -2), y, PAL.leaf, 2, 1);
};

/** Una liana entera: más gruesa que el musgo y con hojas de a pares. Con b10s colgado, tirante. */
function drawLiana(f: Frame, l: Life, grip: Grip | null) {
  const len = l.awake ? Math.round((l.len + (grip ? grip.load ** 2 * STRETCH : 0)) * l.grow) : 5;
  const [sx, sy] = [topX(l) - f.camX, l.y - f.camY];
  for (let i = 0; i < len; i++) {
    const k = i / Math.max(1, len);
    const at = grip
      ? Math.sin(grip.angle) * Math.min(i, grip.rope) + (grip.load > WARNS && i < 6 ? Math.sin(f.t * 60) * 0.6 : 0)
      : Math.sin(f.t * 1.1 + l.phase + i * 0.12) * k * 2.5 + l.bend * i * 0.7 * k;
    const [x, y] = [Math.round(sx + at) - 1, Math.round(sy + (grip ? Math.cos(grip.angle) * i : i))];
    if (!l.awake) dot(f.g, x, y, PAL.stone, 2, 1);
    // por donde se va a cortar, se ve el hilo
    else if (grip && grip.load > WARNS && i > 1 && i < 5) dot(f.g, x, y, PAL.leaf);
    else leafed(f, x, y, i);
  }
  if (!l.awake || l.grow < 1 || grip) return;
  // la punta se enrosca: se reconoce de lejos
  const tip = Math.round(sx + Math.sin(f.t * 1.1 + l.phase + len * 0.12) * 2.5 + l.bend * len * 0.7) - 1;
  dot(f.g, tip + 2, sy + len - 2, PAL.mossLight, 1, 2);
  dot(f.g, tip, sy + len, PAL.mossLight, 2, 1);
}

export function drawLianas(f: Frame, life: Life[], { grip }: Lianas) {
  for (const l of life) {
    const x = l.x - f.camX;
    const y = l.y - f.camY;
    if (isLiana(l) && x > -40 && x < f.w + 40 && y > -l.len - 10 && y < f.h + 10) drawLiana(f, l, grip?.liana === l ? grip : null);
  }
}

export function drawStrand(f: Frame, s: Strand | null) {
  if (!s || (!s.held && s.life < 0.4 && Math.floor(s.life * 30) % 2)) return;
  for (let i = 0; i < STRAND.len; i++) leafed(f, Math.round(s.x - f.camX + Math.sin(f.t * 9 + i * 0.4) * (i / 7)) - 1, Math.round(s.y - f.camY + i - 3), i);
}
