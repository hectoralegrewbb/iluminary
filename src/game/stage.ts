import { intensityAt, type Light } from "@/game/lighting";
import { LEVELS, TILE, buildGrid, type Grid, type LevelDef } from "@/game/levels";
import type { Platform } from "@/game/player";
import { bakeBackground, bakeTiles } from "@/game/terrain";

/** Estado vivo de un nivel: plataformas móviles, cristales, checkpoints, chispas y meta. */

export type Mover = Platform & { ox: number; oy: number; axis: "x" | "y"; amp: number; period: number; phase: number };

export type Crystal = { id: string; x: number; y: number; w: number; h: number; energy: number; flicker: number };

export type Checkpoint = { x: number; y: number; on: boolean };

export type SparkItem = { x: number; y: number; taken: boolean; had: boolean; bob: number };

export type Stage = {
  index: number;
  def: LevelDef;
  grid: Grid;
  pxW: number;
  pxH: number;
  movers: Mover[];
  crystals: Crystal[];
  checkpoints: Checkpoint[];
  sparks: SparkItem[];
  goal: { x: number; y: number };
  charge: number;
  tiles: HTMLCanvasElement;
  bgFar: HTMLCanvasElement;
  bgNear: HTMLCanvasElement;
  t: number;
};

export const GOAL_TIME = 0.5;
const CRYSTAL_HOLD = 0.55;

export function createStage(index: number, takenMask: number): Stage {
  const def = LEVELS[index];
  const grid = buildGrid(def);
  const pxW = def.w * TILE;
  const pxH = def.h * TILE;
  const movers: Mover[] = def.movers.map((m, i) => ({
    id: `m${i}`,
    x: m.x * TILE,
    y: m.y * TILE,
    w: m.w * TILE,
    h: m.h * TILE,
    dx: 0,
    dy: 0,
    ox: m.x * TILE,
    oy: m.y * TILE,
    axis: m.axis,
    amp: m.amp * TILE,
    period: m.period,
    phase: m.phase ?? 0,
  }));
  const crystals: Crystal[] = (def.lightPlats ?? []).map((c, i) => ({
    id: `c${i}`,
    x: c.x * TILE,
    y: c.y * TILE,
    w: c.w * TILE,
    h: 4,
    energy: 0,
    flicker: 0,
  }));
  return {
    index,
    def,
    grid,
    pxW,
    pxH,
    movers,
    crystals,
    checkpoints: def.checkpoints.map((c) => ({ x: c.x * TILE + TILE / 2, y: c.y * TILE, on: false })),
    sparks: def.sparks.map((s, i) => ({
      x: s.x * TILE + TILE / 2,
      y: s.y * TILE + TILE / 2,
      taken: false,
      had: ((takenMask >> i) & 1) === 1,
      bob: i * 1.7,
    })),
    goal: { x: def.goal.x * TILE + TILE / 2, y: def.goal.y * TILE - 10 },
    charge: 0,
    tiles: bakeTiles(def, grid),
    bgFar: bakeBackground(def, pxW, pxH, 0.35, "far"),
    bgNear: bakeBackground(def, pxW, pxH, 0.65, "near"),
    t: 0,
  };
}

export function updateMovers(stage: Stage, dt: number) {
  stage.t += dt;
  for (const m of stage.movers) {
    const off = Math.sin((stage.t / m.period) * Math.PI * 2 + m.phase) * m.amp;
    const nx = m.axis === "x" ? m.ox + off : m.ox;
    const ny = m.axis === "y" ? m.oy + off : m.oy;
    m.dx = nx - m.x;
    m.dy = ny - m.y;
    m.x = nx;
    m.y = ny;
  }
}

/**
 * Los cristales responden solo a luz viva (pasos, saltos, estallidos, destellos).
 * La brasa quieta no los enciende: por eso no podés frenar arriba.
 */
export function updateCrystals(stage: Stage, live: Light[], dt: number): string[] {
  const lit: string[] = [];
  for (const c of stage.crystals) {
    let best = 0;
    for (const fx of [0.1, 0.5, 0.9]) best = Math.max(best, intensityAt(live, c.x + c.w * fx, c.y + 2));
    const was = c.energy > 0;
    if (best > 0.18) c.energy = CRYSTAL_HOLD;
    else c.energy = Math.max(0, c.energy - dt);
    c.flicker += dt * (c.energy < 0.2 ? 30 : 6);
    if (!was && c.energy > 0) lit.push(c.id);
  }
  return lit;
}

export function solidPlatforms(stage: Stage): Platform[] {
  const list: Platform[] = stage.movers.slice();
  for (const c of stage.crystals) {
    if (c.energy > 0) list.push({ id: c.id, x: c.x, y: c.y, w: c.w, h: c.h, dx: 0, dy: 0 });
  }
  return list;
}
