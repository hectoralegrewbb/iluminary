import { dot, type Frame } from "@/game/decor/kit";
import { T_EMPTY, T_SOLID, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { downForce, sideForce, type Gust } from "@/game/nature/bend";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import { themeOf } from "@/game/themes";
import { hash } from "@/game/themes/kit";

/** Hojas, papeles y virutas sueltas en el piso: vuelan al pasar corriendo y caen en otro lado. */

export type Flake = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  floor: number;
  /** Hasta dónde hay piso. */
  x0: number;
  x1: number;
  resting: boolean;
  color: string;
  seed: number;
};

const FALL = 95;
const MAX_FALL = 26;
const KICK = 45;
/** Piso mínimo para que se junten hojas, en casillas. */
const ROOM = 4;

export function createLitter(def: LevelDef, grid: Grid): Flake[] {
  const { litter } = themeOf(def);
  const out: Flake[] = [];
  const flat = (x: number, y: number) => x >= 0 && x < grid.w && y > 0 && y < grid.h && cellAt(grid, x, y) === T_SOLID && cellAt(grid, x, y - 1) === T_EMPTY;
  const heap = (x0: number, x1: number, floor: number, at: number, spread: number, n: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const v = hash(seed + i * 7, floor);
      const x = Math.max(x0 * TILE + 1, Math.min((x1 + 1) * TILE - 2, at + (v - 0.5) * spread));
      out.push({ x, y: floor * TILE - 1, vx: 0, vy: 0, floor: floor * TILE - 1, x0: x0 * TILE + 1, x1: (x1 + 1) * TILE - 2, resting: true, color: litter[Math.floor(hash(i, seed) * litter.length)], seed: v * 20 });
    }
  };
  const span = (x: number, y: number) => {
    let a = x, b = x;
    while (flat(a - 1, y)) a--;
    while (flat(b + 1, y)) b++;
    return [a, b];
  };
  for (const p of def.props ?? []) {
    if (p.kind !== "litter" || !flat(p.x, p.y + 1)) continue;
    const [a, b] = span(p.x, p.y + 1);
    heap(a, b, p.y + 1, p.x * TILE + 4, (p.w ?? 4) * TILE, (p.w ?? 4) * 4, p.x * 3);
  }
  if (def.bare) return out;
  const seed = def.id * 19;
  for (let y = 1; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      if (!flat(x, y)) continue;
      const [a, b] = span(x, y);
      if (b - a + 1 >= ROOM) for (let k = a + 2; k < b; k += 9) if (hash(k + seed, y) < 0.5) heap(a, b, y, k * TILE, 26, 7, k * 11 + y);
      x = b;
    }
  }
  return out;
}

export function stepLitter(list: Flake[], gusts: Gust[], hero: { x: number; y: number }, wind: (x: number, y: number) => number, t: number, dt: number) {
  for (const k of list) {
    if (Math.abs(k.x - hero.x) > NEAR_X || Math.abs(k.y - hero.y) > NEAR_Y) continue;
    const f = sideForce(gusts, k.x, k.y) + wind(k.x, k.y - 2) * 0.3;
    if (Math.abs(f) > KICK) {
      // cada una pesa distinto, así no vuelan en bloque
      const light = 0.6 + (k.seed % 1) * 0.9;
      k.resting = false;
      k.vx += f * 3.2 * light * dt;
      k.vy -= (Math.abs(f) * 3 + Math.max(0, downForce(gusts, k.x, k.y)) * 2) * light * dt;
    }
    if (k.resting) continue;
    k.vy += FALL * dt;
    if (k.vy > MAX_FALL) k.vy = MAX_FALL;
    k.vx *= Math.exp(-1.9 * dt);
    k.x += (k.vx + Math.sin(t * 5 + k.seed) * 9) * dt;
    k.y += k.vy * dt;
    if (k.x < k.x0 || k.x > k.x1) {
      k.x = Math.max(k.x0, Math.min(k.x1, k.x));
      k.vx *= -0.3;
    }
    if (k.y >= k.floor && k.vy >= 0) {
      k.y = k.floor;
      k.vx = k.vy = 0;
      k.resting = true;
    }
  }
}

export function drawLitter(f: Frame, list: Flake[]) {
  for (const k of list) {
    const x = k.x - f.camX;
    const y = k.y - f.camY;
    if (x < -3 || y < -3 || x > f.w + 3 || y > f.h + 3) continue;
    // en el aire gira: se la ve de canto y de frente
    const flat = k.resting || Math.sin(f.t * 9 + k.seed) > -0.2;
    dot(f.g, x, y, k.color, flat ? 2 : 1, flat ? 1 : 2);
  }
}
