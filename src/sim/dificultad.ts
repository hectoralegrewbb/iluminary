import { needsRepair } from "@/game/machine/repair";
import { TILE, type Feet, type LevelDef } from "@/game/levelTypes";
import type { LevelSim, Solution, SolveOptions, Target, World } from "@/sim/simulador";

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

export type Grade = { mark: string; s: Solution };

export function grade(sim: LevelSim, from: Feet | World, to: Target, dash: boolean): Grade | null {
  for (const k of SKILLS) {
    // si viene de otro tramo, el reloj sigue de largo
    for (const t0 of sim.def.movers.length && !("p" in from) ? [0, 1.1] : [0]) {
      const s = sim.solve(from, to, { ...k.opt, dash, t0 });
      if (s) return { mark: k.mark, s };
    }
  }
  return null;
}

/**
 * El último tramo. Si hay una máquina para reparar, antes de la salida hay que activar todo: se juega
 * de una cosa a la que tiene más cerca, sin volver a empezar, y el resultado es la suma.
 */
export function gradeGoal(sim: LevelSim, from: Feet, dash: boolean): Grade | null {
  const { def } = sim;
  if (!needsRepair(def)) return grade(sim, from, goalTarget(def), dash);
  const left = (def.devices ?? []).filter((d) => d.kind !== "laser" && d.kind !== "gate").map((d, sw) => ({ sw, x: d.x * TILE + TILE / 2, y: d.y * TILE + 2, r: 6 }));
  const legs: Grade[] = [];
  let here: Feet | World = from;
  let at = { x: from.x * TILE, y: from.y * TILE };
  while (left.length) {
    left.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y));
    const to = left.shift()!;
    const leg: Grade | null = legs.length && legs[legs.length - 1].s.end.switches[to.sw] ? null : grade(sim, here, to, dash);
    if (!leg && !(legs.length && legs[legs.length - 1].s.end.switches[to.sw])) return null;
    if (!leg) continue;
    legs.push(leg);
    here = leg.s.end;
    at = to;
  }
  const last = grade(sim, here, { ...goalTarget(def), whole: true }, dash);
  if (!last) return null;
  legs.push(last);
  return {
    mark: legs.map((l) => l.mark).sort().pop()!,
    s: {
      frames: legs.reduce((n, l) => n + l.s.frames, 0),
      reach: Math.max(...legs.map((l) => l.s.reach)),
      presses: legs.reduce((n, l) => n + l.s.presses, 0),
      nodes: legs.reduce((n, l) => n + l.s.nodes, 0),
      uses: new Set(legs.flatMap((l) => [...l.s.uses])),
      path: legs.flatMap((l) => l.s.path),
      moves: legs.flatMap((l) => l.s.moves),
      end: last.s.end,
    },
  };
}

/** Si se llega a una luciérnaga, una memoria o una cinta, desde el inicio o algún farol, empezando por el más cercano. */
export function reaches(sim: LevelSim, stops: Feet[], at: Feet, dash: boolean): boolean {
  const near = [...stops].sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y));
  return near.some((s) => (sim.solve(s, sparkTarget(at), { hold: 9, grow: 1, dash, maxNodes: 90000 }) ?? sim.solve(s, sparkTarget(at), { hold: 5, dash, maxNodes: 90000 })) !== null);
}
