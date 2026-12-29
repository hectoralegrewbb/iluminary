import type { Life } from "@/game/life";
import { T_EMPTY, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { still } from "@/game/nature/bend";
import { hash } from "@/game/themes/kit";
import { depthAt, poolAt, type Pool, type Water } from "@/game/water/water";

/** Quién vive en el agua y qué no crece ahí. */

/** Por dónde nada un pez: su pileta, cuánto se aleja y hasta qué fila baja, en píxeles. */
export type Swim = { pool: Pool; reach: number; floor: number };

/** Un pez cada tantas casillas de agua honda. */
const EVERY = 13;
const MOST = 5;
const DEEP = 14;
const REACH = 26;
/** Desde dónde se arriman a la luz del robot. */
const LURED = { x: 70, y: 44 };

/** Las plantas y los bichitos del piso no crecen bajo el agua. */
export const dryLand = (life: Life[], w: Water) => life.filter((l) => l.kind === "fish" || !poolAt(w, l.x + 2, l.y - 2));

function swimAt(grid: Grid, pool: Pool, tx: number, y: number): Swim {
  const open = (x: number) => x * TILE >= pool.x0 && x * TILE < pool.x1 && cellAt(grid, x, Math.floor(y / TILE)) === T_EMPTY;
  let far = 0;
  while (far * TILE < REACH && open(tx - far - 1) && open(tx + far + 1)) far++;
  return { pool, reach: far * TILE, floor: pool.surface + depthAt(grid, tx, pool) - 3 };
}

/** Los peces que aparecen solos, y la pileta de los puestos a mano. */
export function fishFor(def: LevelDef, w: Water, grid: Grid, life: Life[] = []): Life[] {
  for (const l of life) {
    const pool = l.kind === "fish" ? poolAt(w, l.x, l.y) : null;
    if (pool) l.swim = swimAt(grid, pool, Math.floor(l.x / TILE), l.y);
  }
  if (def.bare) return [];
  return w.pools.filter((p) => !p.brew).flatMap((pool) => {
    const cols = Array.from({ length: Math.round((pool.x1 - pool.x0) / TILE) }, (_, i) => pool.x0 / TILE + i).filter((tx) => depthAt(grid, tx, pool) >= DEEP);
    const n = Math.min(MOST, Math.ceil(cols.length / EVERY));
    return Array.from({ length: n }, (_, i): Life => {
      const tx = cols[Math.floor(((i + 0.2 + hash(i + def.id, pool.x0) * 0.6) / n) * cols.length)];
      const deep = depthAt(grid, tx, pool);
      const y = pool.surface + deep * (0.45 + hash(pool.x0 + i, def.id) * 0.35);
      return { kind: "fish", x: tx * TILE + 1, y, variant: 0, awake: false, grow: 0, phase: hash(tx, i) * 20, ox: 0, dir: 1, len: 0, ...still(), squash: 0, hide: 0, cool: 0, cut: 0, pull: null, swim: swimAt(grid, pool, tx, y) };
    });
  });
}

/** Los peces van hacia la luz de b10s, y si se aleja vuelven a lo suyo. */
export function stepFish(l: Life, hero: { x: number; y: number }, dt: number) {
  if (!l.swim) return;
  const { reach } = l.swim;
  const gap = hero.x - l.x;
  const lured = Math.abs(gap) < LURED.x && Math.abs(hero.y - l.y) < LURED.y;
  const want = lured ? Math.max(-reach, Math.min(reach, gap + (l.phase % 2 > 1 ? 13 : -13))) : 0;
  l.ox += (want - l.ox) * Math.min(1, dt * 1.3);
}

/** Dónde está ahora. `null`: se quedó sin agua. */
export function fishAt(l: Life, t: number): { x: number; y: number; dir: 1 | -1 } | null {
  const swing = Math.sin(t * 0.5 + l.phase);
  const reach = l.swim ? Math.min(12, l.swim.reach) : 0;
  const x = l.x + l.ox + swing * reach * (1 - Math.min(1, Math.abs(l.ox) / 20));
  const y = l.y + Math.sin(t * 1.1 + l.phase) * 2;
  const dir = Math.cos(t * 0.5 + l.phase) >= 0 ? 1 : -1;
  if (!l.swim) return { x, y, dir };
  const top = l.swim.pool.surface + 4;
  return top > l.swim.floor ? null : { x, y: Math.max(top, Math.min(l.swim.floor, y)), dir };
}
