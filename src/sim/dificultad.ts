import { TILE, type Feet, type LevelDef } from "@/game/levelTypes";
import type { LevelSim, Solution, SolveOptions, Target } from "@/sim/simulador";

/** Adónde hay que llegar y cuánto cuesta. Lo usan el validador y el botón Comprobar del editor. */

export const goalTarget = (d: LevelDef): Target => ({ x: d.goal.x * TILE + TILE / 2, y: d.goal.y * TILE - 10, r: 12 });
export const lampTarget = (c: Feet): Target => ({ x: c.x * TILE + TILE / 2, y: c.y * TILE - 6, r: 9 });
export const sparkTarget = (s: Feet): Target => ({ x: s.x * TILE + TILE / 2, y: s.y * TILE + TILE / 2, r: 8 });

/** Del más torpe al más preciso: el primero que alcanza dice cuánto exige el tramo. */
const SKILLS: { mark: string; opt: SolveOptions }[] = [
  { mark: "1", opt: { hold: 18, grow: 5, maxNodes: 20000 } },
  { mark: "2", opt: { hold: 15, grow: 4, maxNodes: 25000 } },
  { mark: "3", opt: { hold: 12, grow: 3, maxNodes: 30000 } },
  { mark: "4", opt: { hold: 9, grow: 2, maxNodes: 40000 } },
  { mark: "5", opt: { hold: 6, grow: 1, maxNodes: 80000 } },
  { mark: "6", opt: { hold: 5, grow: 0, maxNodes: 160000 } },
];

export function grade(sim: LevelSim, from: Feet, to: Target, dash: boolean): { mark: string; s: Solution } | null {
  for (const k of SKILLS) {
    for (const t0 of sim.def.movers.length ? [0, 1.1] : [0]) {
      const s = sim.solve(from, to, { ...k.opt, dash, t0 });
      if (s) return { mark: k.mark, s };
    }
  }
  return null;
}
