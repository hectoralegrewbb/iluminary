import type { Tint, TubeInside, TubeMode } from "@/game/elements";
import { T_SOLID, TILE, cellAt, type Grid, type PropDef } from "@/game/levelTypes";

/**
 * Cápsulas con líquido. No cambian las mecánicas: se encienden o se rompen cuando el robot se acerca.
 * Las que guardan algo cuentan como vida descubierta, sin decir nunca por qué.
 */

export type Tube = {
  /** Centro y piso, en píxeles. */
  x: number;
  y: number;
  w: number;
  h: number;
  tint: Tint;
  mode: TubeMode;
  inside: TubeInside;
  /** Luz del líquido, 0 a 1. */
  power: number;
  /** Cuánto líquido queda, 0 a 1. */
  level: number;
  /** Segundos desde que se rajó, o -1 si está sana. */
  crack: number;
  found: boolean;
  /** Hasta dónde corre el charco a cada lado, en píxeles. */
  spill: [number, number];
  seed: number;
};
export type TubeEvent = { type: "on" | "crack" | "burst"; tube: Tube };

const NEAR = 44;
const POWER_TIME = 1.1;
export const BURST_AT = 0.45;
const DRAIN_TIME = 2.6;
const MAX_SPILL = 5;

function puddle(d: PropDef, grid: Grid, dir: 1 | -1): number {
  let n = 0;
  while (n < MAX_SPILL && cellAt(grid, d.x + dir * n, d.y + 1) === T_SOLID && cellAt(grid, d.x + dir * n, d.y) !== T_SOLID) n++;
  return n * TILE - TILE / 2;
}

export function createTubes(defs: PropDef[] | undefined, grid: Grid): Tube[] {
  return (defs ?? []).filter((d) => d.kind === "tube").map((d) => {
    const mode = d.mode ?? "wake";
    return {
      x: d.x * TILE + TILE / 2, y: (d.y + 1) * TILE, w: (d.w ?? 3) * TILE, h: (d.h ?? 6) * TILE,
      tint: d.tint ?? "spark", mode, inside: d.inside ?? "none",
      power: mode === "lit" || mode === "breaks" ? 1 : 0, level: mode === "broken" ? 0 : 1, crack: mode === "broken" ? 99 : -1,
      found: false, spill: [Math.max(0, puddle(d, grid, -1)), Math.max(0, puddle(d, grid, 1))], seed: (d.x * 7 + d.y * 13) % 17,
    };
  });
}

export const isInhabited = (t: Tube) => t.inside !== "none" && t.mode !== "broken";

export function stepTubes(list: Tube[], hero: { x: number; y: number }, dt: number, front: number | null): TubeEvent[] {
  const ev: TubeEvent[] = [];
  for (const t of list) {
    const near = Math.abs(hero.x - t.x) < NEAR + t.w / 2 && hero.y > t.y - t.h - 24 && hero.y < t.y + 28;
    if (near && t.mode !== "dark" && t.mode !== "broken" && !t.found) {
      t.found = true;
      ev.push({ type: "on", tube: t });
    }
    if (t.mode === "wake" && t.found) t.power = Math.min(1, t.power + dt / POWER_TIME);
    // el derrumbe rompe todo lo que alcanza
    const hit = (t.mode === "breaks" && Math.abs(hero.x - t.x) < 26 + t.w / 2 && near) || (front !== null && front > t.x - 30);
    if (hit && t.crack < 0) {
      t.crack = 0;
      ev.push({ type: "crack", tube: t });
    }
    if (t.crack >= 0 && t.mode !== "broken") {
      const before = t.crack;
      t.crack += dt;
      if (before < BURST_AT && t.crack >= BURST_AT) ev.push({ type: "burst", tube: t });
      if (t.crack > BURST_AT) t.level = Math.max(0, t.level - dt / DRAIN_TIME);
    }
  }
  return ev;
}
