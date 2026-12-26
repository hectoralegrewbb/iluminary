import type { KindOf } from "@/game/elements";
import { T_EMPTY, T_SOLID, TILE, cellAt, type AutoDef, type Grid, type LevelDef } from "@/game/levelTypes";
import { walkSpan } from "@/game/foes";
import { newJob, stepCollector, stepOperator, type Job } from "@/game/workers/workers";
import { themeOf } from "@/game/themes";
import { hash } from "@/game/themes/kit";

/**
 * Vida artificial: las máquinas chicas que mantienen la ciudad. No lastiman ni ayudan. Están en lo suyo
 * hasta que el robot se acerca; ahí lo miran, se corren, se esconden o se encienden. No cuentan como
 * vida descubierta, porque no lo son.
 */

export type AutoKind = KindOf<"bot">;
export type Auto = {
  kind: AutoKind;
  /** Punto de apoyo en píxeles: el piso, el techo o el centro si flota. */
  x: number;
  y: number;
  /** Cuánto se corrió de su lugar. */
  ox: number;
  oy: number;
  /** Hasta dónde puede ir a cada lado, en píxeles. */
  from: number;
  to: number;
  dir: 1 | -1;
  /** Energía, 0 a 1: sube cerca del robot o con un pulso del piso. */
  on: number;
  /** Cuánto le presta atención al robot, 0 a 1. */
  heed: number;
  /** Segundos que le quedan haciendo lo que hace. */
  busy: number;
  len: number;
  variant: number;
  seed: number;
  /** En qué anda, si tiene un trabajo (workers/). */
  job: Job;
};

const NEAR = 62;
const CLOSE = 26;

function make(d: AutoDef, grid: Grid): Auto {
  const px = d.x * TILE + TILE / 2;
  const span = d.kind === "sweeper" || d.kind === "collector" ? walkSpan(d, 7, grid) : { from: d.x - 5, to: d.x + 5 };
  // el juntador es ancho: frena antes del borde para que no asome medio cuerpo
  if (d.kind === "collector" && span.to > span.from) Object.assign(span, { from: Math.min(d.x, span.from + 1), to: Math.max(d.x, span.to - 1) });
  let drop = 0;
  while (drop < (d.len ?? 5) + 1 && cellAt(grid, d.x, d.y + drop + 1) === T_EMPTY) drop++;
  const hangs = d.kind === "mender" || d.kind === "lens";
  return {
    kind: d.kind, x: px, y: hangs ? d.y * TILE : d.kind === "courier" ? d.y * TILE + TILE / 2 : (d.y + 1) * TILE,
    ox: 0, oy: 0, from: span.from * TILE + 4 - px, to: span.to * TILE + 4 - px, dir: hash(d.x, d.y) > 0.5 ? 1 : -1,
    on: 0, heed: 0, busy: hash(d.y, d.x) * 3, len: Math.max(1, drop) * TILE, variant: d.kind === "operator" ? (d.flip ? -1 : 1) : (d.variant ?? Math.floor(hash(d.x + 3, d.y) * 5)), seed: hash(d.x, d.y + 5) * 20, job: newJob(hash(d.x, d.y) * 9),
  };
}

/** Las que pone cada tema solas, repartidas por pisos, techos y aire. */
function grow(def: LevelDef, grid: Grid): AutoDef[] {
  const pool = themeOf(def).machines;
  if (!pool || def.bare) return [];
  const out: AutoDef[] = [];
  const seed = def.id * 53;
  const taken = [def.spawn, def.goal, ...def.checkpoints];
  const busy = (x: number, y: number) => taken.some((r) => Math.abs(r.x - x) < 2 && Math.abs(r.y - y) < 2) || (def.props ?? []).some((q) => Math.abs(q.x - x) < 2 && Math.abs(q.y - y) < 2) || (def.autos ?? []).some((q) => Math.abs(q.x - x) < 4 && Math.abs(q.y - y) < 3);
  const onBelt = (x: number, y: number) => (def.belts ?? []).some((b) => y >= b.y && y < b.y + b.h && x >= b.x && x < b.x + b.w);
  const open = (x: number, y: number) => cellAt(grid, x, y) === T_EMPTY;
  for (let y = 2; y < grid.h; y++) {
    let last = -9;
    for (let x = 2; x < grid.w - 2; x++) {
      const v = hash(x + seed, y * 3);
      if (cellAt(grid, x, y) === T_SOLID && open(x, y - 1) && open(x, y - 2) && x - last > 1 && v < 0.46 && !busy(x, y - 1) && !onBelt(x, y)) {
        last = x;
        const flat = open(x - 1, y - 1) && open(x + 1, y - 1) && !open(x - 1, y) && !open(x + 1, y);
        const pick = hash(y, x + seed);
        const kind = pick > 0.9 && flat ? pool.walker : pool.floor[Math.floor((pick / 0.9) * pool.floor.length) % pool.floor.length];
        out.push({ kind, x, y: y - 1 });
      }
      if (cellAt(grid, x, y) === T_SOLID && open(x, y + 1) && open(x, y + 2) && open(x, y + 3) && hash(x + 17, y + seed) < 0.075) out.push({ kind: pool.hang[Math.floor(hash(y, x) * pool.hang.length)], x, y: y + 1, len: 2 + Math.floor(hash(x, y + 1) * 5) });
      if (open(x, y) && open(x - 3, y) && open(x + 3, y) && open(x, y + 2) && open(x, y - 2) && hash(x * 7 + seed, y * 11) < 0.0016) out.push({ kind: pool.air, x, y });
    }
  }
  return out;
}

export const createAutomata = (def: LevelDef, grid: Grid): Auto[] => [...grow(def, grid), ...(def.autos ?? [])].map((d) => make(d, grid));

const ease = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, k);

export function stepAutomata(list: Auto[], hero: { x: number; y: number }, dt: number) {
  for (const a of list) {
    const dx = hero.x - (a.x + a.ox);
    const dy = hero.y - (a.y + a.oy);
    if (Math.abs(dx) > 340 || Math.abs(dy) > 240) continue;
    const d = Math.hypot(dx, dy);
    a.heed = ease(a.heed, d < NEAR ? 1 : 0, dt * 5);
    a.on = d < NEAR ? Math.min(1, a.on + dt * 3) : Math.max(0, a.on - dt * 0.35);
    a.busy -= dt;
    const side = dx > 0 ? 1 : -1;
    if (a.kind === "sweeper") {
      // barre; si el robot se acerca, frena y lo mira; si se le viene encima, se corre
      let v = a.busy % 3 > 0.7 ? 11 * a.dir : 0;
      if (d < CLOSE) v = -side * 58;
      else if (d < NEAR) {
        v = 0;
        a.dir = side;
      }
      if (d < CLOSE) a.dir = side === 1 ? -1 : 1;
      a.ox = Math.max(a.from, Math.min(a.to, a.ox + v * dt));
      if (d >= NEAR && (a.ox <= a.from || a.ox >= a.to)) a.dir = a.ox <= a.from ? 1 : -1;
      if (a.busy < -30) a.busy = 30;
    } else if (a.kind === "mender") {
      // baja a soldar; con el robot cerca recoge el cable
      const goal = d < NEAR ? 5 : a.len * (0.55 + Math.sin(a.seed + a.busy * 0.4) * 0.45);
      a.oy = ease(a.oy, goal, dt * (d < NEAR ? 9 : 1.6));
    } else if (a.kind === "courier") {
      a.ox += a.dir * (d < NEAR ? 46 : 20) * dt;
      if (a.ox > a.to) a.dir = -1;
      if (a.ox < a.from) a.dir = 1;
      a.oy = ease(a.oy, d < NEAR ? (dy > 0 ? -12 : 12) : 0, dt * 3);
    } else if (a.kind === "collector") stepCollector(a, hero, dt);
    else if (a.kind === "operator") stepOperator(a, dt);
    else if (a.kind === "lens" && d < NEAR * 2.4) a.dir = side;
  }
}

/** Un pulso del piso enciende lo que esté apoyado ahí. */
export function wakeAt(list: Auto[], x: number, y: number) {
  for (const a of list) if (Math.abs(a.y - y) < 4 && Math.abs(a.x + a.ox - x) < 7) a.on = 1;
}
