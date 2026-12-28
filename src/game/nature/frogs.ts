import { dot, type Frame } from "@/game/decor/kit";
import { T_EMPTY, T_SOLID, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import { PAL } from "@/game/palette";
import { themeOf } from "@/game/themes";
import { hash } from "@/game/themes/kit";

/** Ranas de las cloacas. Pálidas, casi ciegas. Si alguien se arrima con apuro, saltan para el otro lado. */

export type Frog = { x: number; y: number; hx: number; dir: 1 | -1; hop: number; wait: number; seed: number };

const HOP = 0.42;
const LEAP = 22;
const HIGH = 13;
const SHY = 34;
const RANGE = 72;
const APART = 30;

const stands = (grid: Grid, x: number, y: number) => {
  const tx = Math.floor(x / TILE);
  const row = Math.round(y / TILE);
  return cellAt(grid, tx, row) === T_SOLID && cellAt(grid, tx, row - 1) === T_EMPTY && cellAt(grid, tx, row - 2) === T_EMPTY;
};

export function createFrogs(def: LevelDef, grid: Grid): Frog[] {
  const out: Frog[] = [];
  const add = (x: number, y: number) => out.push({ x, y, hx: x, dir: hash(x, y) > 0.5 ? 1 : -1, hop: -1, wait: 0, seed: hash(x, y) * 20 });
  for (const p of def.props ?? []) if (p.kind === "frog") add(p.x * TILE + 4, (p.y + 1) * TILE);
  if (def.bare || themeOf(def).id !== "sewer") return out;
  const wet = (x: number, y: number) => (def.waters ?? []).some((w) => x >= w.x - 1 && x <= w.x + (w.w ?? 1) && y <= w.y && y > w.y - (w.h ?? 1));
  let last = -APART;
  for (let x = 3; x < grid.w - 4; x++) for (let y = 3; y < grid.h; y++) {
    if (x - last < APART) break;
    if (![-1, 0, 1].every((k) => stands(grid, (x + k) * TILE + 4, y * TILE)) || wet(x, y - 1) || hash(x * 3 + def.id, y) > 0.3) continue;
    add(x * TILE + 4, y * TILE);
    last = x;
  }
  return out;
}

export function stepFrogs(list: Frog[], hero: { x: number; y: number }, speed: number, grid: Grid, dt: number) {
  for (const r of list) {
    const gap = hero.x - r.x;
    if (Math.abs(gap) > NEAR_X || Math.abs(hero.y - r.y) > NEAR_Y) continue;
    r.wait -= dt;
    if (r.hop >= 0) {
      r.hop += dt / HOP;
      r.x += (r.dir * LEAP * dt) / HOP;
      if (r.hop >= 1) Object.assign(r, { hop: -1, wait: 0.12 });
      continue;
    }
    const scared = Math.abs(gap) < SHY && Math.abs(hero.y + 6 - r.y) < 26 && speed > 20;
    if (!scared || r.wait > 0) continue;
    const away = gap > 0 ? -1 : 1;
    // para el otro lado; si no hay piso, por encima de quien venga
    const way = ([away, -away] as const).find((d) => stands(grid, r.x + d * LEAP, r.y) && Math.abs(r.x + d * LEAP - r.hx) < RANGE);
    if (way) Object.assign(r, { dir: way, hop: 0 });
  }
}

const SKIN = "#a9b39a";
const SHADE = "#66705f";

export function drawFrogs(f: Frame, list: Frog[]) {
  const { g, t } = f;
  for (const r of list) {
    const air = r.hop >= 0;
    const x = Math.round(r.x - f.camX);
    const y = Math.round(r.y - f.camY - (air ? Math.sin(r.hop * Math.PI) * HIGH : 0));
    if (x < -12 || y < -4 || x > f.w + 12 || y > f.h + 20) continue;
    const at = (o: number, w = 1) => (r.dir > 0 ? x + o : x - o - w + 1);
    if (air) {
      dot(g, at(-6, 4), y - 2, SHADE, 4, 1);
      dot(g, at(-3, 7), y - 5, PAL.void, 7, 5);
      dot(g, at(-2, 5), y - 4, SKIN, 5, 3);
      dot(g, at(3, 2), y - 2, SHADE, 2, 1);
    } else {
      dot(g, at(-4, 9), y - 4, PAL.void, 9, 4);
      dot(g, at(-3, 7), y - 3, SKIN, 7, 2);
      dot(g, at(-2, 5), y - 5, SKIN, 5, 2);
      dot(g, at(-4, 3), y - 1, SHADE, 3, 1);
      dot(g, at(2, 2), y - 1, SHADE, 2, 1);
      // la garganta late
      if (Math.sin(t * 7 + r.seed) > 0.2) dot(g, at(3, 2), y - 2, PAL.lime, 2, 1);
    }
    dot(g, at(1, 2), y - 6, SKIN, 2, 1);
    if ((t + r.seed) % 3.1 > 0.15) dot(g, at(2), y - 6, PAL.gold);
  }
}
