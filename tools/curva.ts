import { LEVELS } from "@/game/levels";
import { T_ONEWAY, T_SOLID, TILE, cellAt, type LevelDef } from "@/game/levelTypes";
import { goalTarget, grade, lampTarget } from "@/sim/dificultad";
import { HERO_H } from "@/game/player";
import { LevelSim, type Solution } from "@/sim/simulador";
import { legRate, type Leg, type Stand, type Via } from "./torpe";

/**
 * Curva de dificultad: toma el recorrido del validador, lo parte en saltos de piso a piso y mide
 * cuántas veces le sale cada uno al jugador torpe. Los saltos sobre chapas o cristales no se miden.
 */

function standAt(sim: LevelSim, x: number, feet: number): Stand | null {
  const row = Math.round(feet / TILE);
  const floor = (c: number) => {
    const v = cellAt(sim.grid, c, row);
    return (v === T_SOLID || v === T_ONEWAY) && cellAt(sim.grid, c, row - 1) !== T_SOLID;
  };
  let x0 = [0, 1, -1].map((d) => Math.floor(x / TILE) + d).find(floor);
  if (x0 === undefined) return null;
  let x1 = x0;
  while (floor(x0 - 1)) x0--;
  while (floor(x1 + 1)) x1++;
  return { x0, x1, row };
}

const NOWHERE = { x: -999, y: -999, r: 1 };

/** Repite la solución cuadro por cuadro y corta cada vez que el robot apoya en otro piso. */
function legs(def: LevelDef, sim: LevelSim, route: Solution, from: { x: number; y: number }): Leg[] {
  const out: Leg[] = [];
  let stand = standAt(sim, from.x * TILE + 4, from.y * TILE);
  let via: Via[] = [];
  let ride = false;
  const marks = [...(def.orbs ?? []), ...(def.springs ?? [])];
  let w = sim.start(from.x, from.y, 0);
  for (const { move, frames } of route.moves) {
    for (let f = 0; f < frames; f++) {
      const r = sim.play(w, f ? { ...move, press: false, dash: false } : move, 1, 0, NOWHERE);
      if (!r) return out;
      w = r.w;
      const { p } = w;
      for (const m of marks) if (Math.hypot(p.x + 4 - m.x * TILE - 4, p.y + 6 - m.y * TILE - 4) < 13 && !via.some((v) => v.x === m.x && v.row === m.y)) via.push({ x: m.x, row: m.y });
      if (p.rideId) ride = true;
      if (!p.grounded || p.rideId) continue;
      const s = standAt(sim, p.x + 4, p.y + HERO_H);
      if (!s) continue;
      if (stand && !ride && (s.row !== stand.row || s.x0 !== stand.x0)) out.push({ from: stand, via, to: s });
      stand = s;
      via = [];
      ride = false;
    }
  }
  return out;
}

export function showCurve(from: number, to: number) {
  for (let i = from - 1; i < to; i++) {
    const def = LEVELS[i];
    const sim = new LevelSim(def);
    const stops = [def.spawn, ...def.checkpoints];
    const rates: number[] = [];
    const hard: string[] = [];
    stops.forEach((s, k) => {
      const r = grade(sim, s, k + 1 < stops.length ? lampTarget(stops[k + 1]) : goalTarget(def), true);
      if (r) for (const l of legs(def, sim, r.s, s)) {
        const rate = legRate(def, l, 0, 0, 120);
        rates.push(rate);
        if (rate < 0.05) hard.push(`     col ${l.from.x0}-${l.from.x1} fila ${l.from.row} → ${(l.via ?? []).map((v) => `(${v.x},${v.row}) → `).join("")}col ${l.to.x0}-${l.to.x1} fila ${l.to.row}`);
      }
    });
    const all = rates.reduce((n, r) => n + Math.log2(1 / Math.max(r, 0.01)), 0);
    console.log(`${String(i + 1).padStart(2)} ${def.name.padEnd(17)} cuesta ${all.toFixed(0).padStart(3)}  ${rates.map((r) => Math.round(r * 100)).join(" ")}`);
    hard.forEach((h) => console.log(h));
  }
}
