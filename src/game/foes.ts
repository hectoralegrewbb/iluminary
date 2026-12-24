import { T_ONEWAY, T_SOLID, TILE, cellAt, type FoeDef, type FoeKind, type Grid } from "@/game/levelTypes";
import { HERO_H, HERO_W } from "@/game/player";

/**
 * Máquinas de guardia. Su posición depende solo del reloj del nivel, como las chapas, así el juego
 * y el validador ven exactamente lo mismo y siempre se les puede aprender el ritmo.
 */

export type Foe = {
  kind: FoeKind;
  /** Centro del recorrido, en píxeles. Para el guardia, `oy` es el piso. */
  ox: number;
  oy: number;
  axis: "x" | "y";
  /** Mitad del recorrido, en píxeles. */
  amp: number;
  period: number;
  phase: number;
  x: number;
  y: number;
  dir: 1 | -1;
};

/** Zona que lastima, medida desde la posición. Un poco menor que el dibujo, a favor del jugador. */
const BODY: Record<FoeKind, { x: number; y: number; w: number; h: number }> = {
  drone: { x: -4, y: -2, w: 8, h: 5 },
  guard: { x: -3, y: -9, w: 7, h: 8 },
};

/** Hasta dónde puede caminar el guardia sin caerse ni chocar. */
function walkSpan(def: FoeDef, grid: Grid): { from: number; to: number } {
  const floor = def.y + 1;
  const fits = (x: number) => {
    const under = cellAt(grid, x, floor);
    return (under === T_SOLID || under === T_ONEWAY) && cellAt(grid, x, def.y) !== T_SOLID;
  };
  let from = def.x;
  let to = def.x;
  while (def.x - from < def.amp && fits(from - 1)) from--;
  while (to - def.x < def.amp && fits(to + 1)) to++;
  return { from, to };
}

export function createFoes(defs: FoeDef[] | undefined, grid: Grid): Foe[] {
  return (defs ?? []).map((d) => {
    const base = { kind: d.kind, period: d.period, phase: d.phase ?? 0, x: 0, y: 0, dir: 1 as const };
    if (d.kind === "drone") return { ...base, ox: d.x * TILE + TILE / 2, oy: d.y * TILE + TILE / 2, axis: d.axis, amp: d.amp * TILE };
    const span = walkSpan(d, grid);
    return { ...base, ox: ((span.from + span.to + 1) / 2) * TILE, oy: (d.y + 1) * TILE, axis: "x" as const, amp: ((span.to - span.from) / 2) * TILE };
  });
}

/** Mueve cada máquina al lugar que le toca en el segundo `t`. */
export function placeFoes(foes: Foe[], t: number) {
  for (const f of foes) {
    const turn = (t / f.period) * Math.PI * 2 + f.phase;
    // El guardia va a velocidad pareja y frena en las puntas; el dron se hamaca.
    const k = f.kind === "guard" ? Math.max(-1, Math.min(1, (Math.asin(Math.sin(turn)) / (Math.PI / 2)) * 1.12)) : Math.sin(turn);
    f.x = f.ox + (f.axis === "x" ? k * f.amp : 0);
    f.y = f.oy + (f.axis === "y" ? k * f.amp : 0);
    f.dir = Math.cos(turn) >= 0 ? 1 : -1;
  }
}

export function touchesFoe(foes: Foe[], p: { x: number; y: number }, grow = 0): boolean {
  for (const f of foes) {
    const b = BODY[f.kind];
    const x = f.x + b.x - grow;
    const y = f.y + b.y - grow;
    if (p.x + 1 < x + b.w + grow * 2 && p.x + HERO_W - 1 > x && p.y + 2 < y + b.h + grow * 2 && p.y + HERO_H - 1 > y) return true;
  }
  return false;
}
