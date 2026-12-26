import type { Devices } from "@/game/devices";
import { T_EMPTY, T_ONEWAY, T_SOLID, TILE, cellAt, type Grid, type LevelDef, type WaterDef } from "@/game/levelTypes";
import { HERO_H, HERO_W, type Platform } from "@/game/player";

/**
 * El agua: piletas, cascadas, tablas que flotan y cables que le dan corriente. Lógica pura, la misma
 * para el juego y el validador. Cuánto frena lo decide la física del robot (player.ts) con `wet`.
 */

export type Pool = {
  id: number;
  x0: number;
  x1: number;
  bottom: number;
  /** Alto en reposo y alto con los interruptores o la inundación, en píxeles. */
  base: number;
  to: number;
  speed: number;
  channel: number;
  flood: boolean;
  /** Ya empezó a inundarse. */
  rising: boolean;
  amp: number;
  period: number;
  phase: number;
  level: number;
  /** Fila de la superficie, en píxeles del nivel. */
  surface: number;
  /** Color: 0 es limpia; el resto, contaminada. */
  brew: number;
};
export type Fall = { x: number; y: number; w: number; /** Hasta el primer piso, en píxeles. */ len: number; on: number; off: number; phase: number; channel: number; shut: boolean; flow: FallState; brew: number };
export type FallState = "on" | "warn" | "off";
/** Tabla que flota. `low` y `high`: hasta dónde la dejan bajar y subir el piso y el techo. */
export type Raft = Platform & { pool: number; low: number; high: number; /** Segundos de peso encima: de ahí sale cuánto se hundió. */ load: number };
export type Wire = { x: number; y: number; len: number; pool: number; on: number; off: number; phase: number };
export type Water = { pools: Pool[]; falls: Fall[]; rafts: Raft[]; wires: Wire[]; /** El terreno que no cambia. */ still: Grid; /** Lo que aguanta tapado, de 1 a 0. */ breath: number };

/** Lo que tarda en apagarse b10s con la cabeza tapada, y lo que tarda en recuperarse. */
export const HOLDS = 2;
const RECOVERS = 0.8;
/** Lo que aguanta tocando agua contaminada, aunque sea con los pies. Tapado se suman las dos. */
export const TAINTED = 2.6;
/** Con esto encima de los pies ya no asoma la cabeza. */
const COVERED = HERO_H - 1;
/** Una inundación nunca espera al robot pegada a sus pies: al volver a un farol le deja este aire. */
const HEAD_START = 5 * TILE;
/** Si b10s le sacó mucha ventaja, la inundación se apura: nunca hay que esperarla un rato largo. */
const FAR = 10 * TILE;
/** Empieza cuando b10s se acerca al agua, no cuando recién se asoma al pozo. */
const WAKES = 8 * TILE;
const CATCH_UP = 4;
const FALL_WARN = 0.5;
const WIRE_WARN = 0.6;
const RAFT_H = 5;
/** Cuánto asoma la tabla. */
const FREEBOARD = 3;
const MAX_FALL = 80 * TILE;
/** Con b10s arriba la tabla se hunde, primero despacio y después de golpe: medio segundo en seco, y al segundo y medio lo tapa. */
const dipOf = (load: number) => 3 * load + 5 * load * load;
const MOST_LOAD = 1.8;
/** Libre, vuelve a flotar más rápido de lo que se hundió. */
const REFLOATS = 1.7;

const blocks = (grid: Grid, tx: number, ty: number) => cellAt(grid, tx, ty) === T_SOLID;

export function createWater(defs: WaterDef[] | undefined, still: Grid): Water {
  const list = defs ?? [];
  const pools = list.filter((d) => d.kind === "water").map((d, id): Pool => {
    const bottom = (d.y + 1) * TILE;
    const base = (d.h ?? 2) * TILE;
    return {
      id, x0: d.x * TILE, x1: (d.x + (d.w ?? 10)) * TILE, bottom, base, to: (d.to ?? 0) * TILE, speed: (d.speed ?? 4) * TILE,
      channel: d.channel ?? 0, flood: d.flood ?? false, rising: false,
      amp: (d.amp ?? 0) * TILE, period: d.period ?? 6, phase: d.phase ?? 0, level: base, surface: bottom - base, brew: d.variant ?? 0,
    };
  });
  /** La pileta de esa columna: la más cercana hacia abajo. */
  const under = (x: number, y: number) => pools.filter((p) => x >= p.x0 && x < p.x1 && p.bottom > y).sort((a, b) => a.bottom - b.bottom)[0]?.id ?? -1;
  const out: Water = { pools, falls: [], rafts: [], wires: [], still, breath: 1 };
  for (const d of list) {
    const x = d.x * TILE;
    const y = d.y * TILE;
    if (d.kind === "fall") {
      const w = d.w ?? 2;
      const mid = d.x + (w >> 1);
      let n = 0;
      while (n * TILE < MAX_FALL && d.y + n < still.h && !blocks(still, mid, d.y + n)) n++;
      out.falls.push({ x, y, w: w * TILE, len: n * TILE, on: d.on ?? 2, off: d.off ?? 0, phase: d.phase ?? 0, channel: d.channel ?? 0, shut: false, flow: "on", brew: d.variant ?? 0 });
    } else if (d.kind === "wire") {
      const len = (d.len ?? 3) * TILE;
      out.wires.push({ x: x + TILE / 2, y, len, pool: under(x + TILE / 2, y), on: d.on ?? 1.2, off: d.off ?? 2.2, phase: d.phase ?? 0 });
    } else if (d.kind === "raft") {
      const w = (d.w ?? 4) * TILE;
      const cols = Array.from({ length: d.w ?? 4 }, (_, i) => d.x + i);
      const free = (ty: number, ...ok: number[]) => cols.every((c) => ok.includes(cellAt(still, c, ty)));
      // sin agua se apoya en el piso o en una viga; subiendo, a las vigas las atraviesa
      let low = d.y;
      while (low + 1 < still.h && free(low + 1, T_EMPTY)) low++;
      let high = d.y;
      while (high > 0 && free(high - 1, T_EMPTY, T_ONEWAY)) high--;
      out.rafts.push({ id: `r${out.rafts.length}`, x, y, w, h: RAFT_H, dx: 0, dy: 0, pool: under(x + w / 2, y), low: (low + 1) * TILE - RAFT_H, high: high * TILE, load: 0 });
    }
  }
  settleWater(out, 0);
  return out;
}

const turn = (t: number, cycle: number, phase: number) => ((((t + phase * cycle) % cycle) + cycle) % cycle);

/** Reloj de lo que se prende y se apaga: primero apagado, después avisa y se enciende. */
function pulseAt(k: { on: number; off: number; phase: number }, t: number, warn: number): FallState {
  if (k.off <= 0) return "on";
  const at = turn(t, k.on + k.off, k.phase);
  return at >= k.off ? "on" : at >= k.off - warn ? "warn" : "off";
}

export const wireState = (k: Wire, t: number) => pulseAt(k, t, WIRE_WARN);

/** Acomoda superficies, cascadas y tablas a la hora `t`, sin avanzar los niveles. */
export function settleWater(w: Water, t: number) {
  for (const p of w.pools) p.surface = p.bottom - Math.max(0, p.level + (p.amp ? Math.sin((t / p.period + p.phase) * Math.PI * 2) * p.amp : 0));
  for (const f of w.falls) f.flow = f.shut ? "off" : pulseAt(f, t, FALL_WARN);
  for (const r of w.rafts) {
    const p = w.pools[r.pool];
    const float = p && p.surface < p.bottom ? p.surface - FREEBOARD + dipOf(r.load) + Math.sin(t * 1.4 + r.x) * 0.6 : r.low;
    const y = Math.max(r.high, Math.min(r.low, float));
    r.dy = y - r.y;
    r.y = y;
  }
}

/** ¿Están tocados todos los interruptores de ese circuito? */
const opened = (d: Devices, channel: number) => channel > 0 && d.switches.some((s) => s.channel === channel) && d.switches.every((s) => s.channel !== channel || s.on);

/** Mueve los niveles. Va antes que el robot, como las chapas, para que lo que flota lo lleve. */
export function stepWater(w: Water, d: Devices, hero: { x: number; y: number; rideId?: string | null }, t: number, dt: number) {
  for (const p of w.pools) {
    const feet = hero.y + HERO_H;
    const cx = hero.x + HERO_W / 2;
    if (p.flood && !p.rising && cx >= p.x0 && cx < p.x1 && feet <= p.bottom && feet > p.surface - WAKES) p.rising = true;
    const goal = (p.flood ? p.rising : opened(d, p.channel)) ? p.to : p.base;
    const step = p.speed * dt * (p.rising && p.surface - feet > FAR ? CATCH_UP : 1);
    p.level = Math.abs(goal - p.level) <= step ? goal : p.level + Math.sign(goal - p.level) * step;
  }
  for (const f of w.falls) f.shut = opened(d, f.channel);
  for (const r of w.rafts) r.load = hero.rideId === r.id ? Math.min(MOST_LOAD, r.load + dt) : Math.max(0, r.load - dt * REFLOATS);
  settleWater(w, t);
}

/** El robot vuelve a un farol: respira, cada pileta va a donde la dejan sus válvulas y las inundaciones bajan hasta dejarle aire. */
export function resetWater(w: Water, d: Devices, feet: { x: number; y: number }, t: number) {
  w.breath = 1;
  for (const r of w.rafts) r.load = 0;
  for (const p of w.pools) {
    if (!p.flood) {
      p.level = opened(d, p.channel) ? p.to : p.base;
      continue;
    }
    p.rising = false;
    // si el farol está afuera del pozo, el pozo vuelve a cero
    const within = feet.x >= p.x0 && feet.x < p.x1;
    p.level = within ? Math.max(p.base, Math.min(p.to, p.bottom - feet.y - HEAD_START)) : p.base;
  }
  settleWater(w, t);
}

export const poolAt = (w: Water, x: number, y: number): Pool | null => w.pools.find((p) => x >= p.x0 && x < p.x1 && y > p.surface && y <= p.bottom) ?? null;

/** Lo que el agua le hace al robot en este cuadro. */
export type Soak = { /** Parte del cuerpo bajo el agua, 0 a 1. */ wet: number; /** Está abajo de una cascada. */ pour: boolean; /** La toca contaminada. */ taint: boolean; pool: Pool | null };

export function soakOf(w: Water, p: { x: number; y: number }): Soak {
  const cx = p.x + HERO_W / 2;
  const feet = p.y + HERO_H;
  let pool: Pool | null = null;
  let deep = 0;
  for (const k of w.pools) {
    if (cx < k.x0 || cx >= k.x1 || p.y >= k.bottom || feet - k.surface <= deep) continue;
    deep = feet - k.surface;
    pool = k;
  }
  const over = w.falls.find((f) => f.flow === "on" && cx > f.x + 1 && cx < f.x + f.w - 1 && feet > f.y && p.y < f.y + f.len && !(pool && p.y > pool.surface));
  return { wet: Math.min(1, deep / COVERED), pour: over !== undefined, taint: (pool as Pool | null)?.brew ? true : !!over?.brew, pool };
}

/** Con la cabeza tapada, o tocando agua contaminada, se le va la luz; afuera vuelve. Devuelve si ya no aguantó. */
export function breathe(w: Water, s: Soak, dt: number): boolean {
  const loss = (s.wet >= 1 ? 1 / HOLDS : 0) + (s.taint ? 1 / TAINTED : 0);
  w.breath = loss ? w.breath - dt * loss : Math.min(1, w.breath + dt / RECOVERS);
  return w.breath <= 0;
}

/** ¿Está tocando agua con corriente? */
export const shocked = (w: Water, s: Soak, t: number) => s.pool !== null && w.wires.some((k) => k.pool === s.pool!.id && wireState(k, t) === "on");

/** Por dónde se escaparía el agua en su punto más alto: costados sin pared. Un nivel bien hecho no tiene ninguno. */
export function leaks(w: Water): { x: number; y: number }[] {
  return w.pools.flatMap((p) => {
    const top = p.bottom - Math.max(p.base, p.channel || p.flood ? p.to : 0) - p.amp;
    const rows = Array.from({ length: Math.max(0, Math.ceil((p.bottom - top) / TILE)) }, (_, i) => Math.floor(top / TILE) + i).filter((ty) => (ty + 1) * TILE > top && ty * TILE < p.bottom);
    return ([[p.x0 / TILE, -1], [p.x1 / TILE - 1, 1]] as const).flatMap(([tx, side]) => {
      const ty = rows.find((row) => !blocks(w.still, tx, row) && !blocks(w.still, tx + side, row));
      return ty === undefined ? [] : [{ x: tx + side, y: ty }];
    });
  });
}

/** Los circuitos que mueven agua: sus interruptores son válvulas. */
export const valveChannels = (def: LevelDef): Set<number> => new Set((def.waters ?? []).flatMap((d) => ((d.kind === "water" || d.kind === "fall") && d.channel ? [d.channel] : [])));

/** Filas de aire que el robot tiene bajo la superficie en esa columna, para saber si lo tapa. */
export function depthAt(grid: Grid, tx: number, p: Pool): number {
  let ty = Math.floor(p.surface / TILE);
  if (blocks(grid, tx, ty)) return 0;
  while ((ty + 1) * TILE < p.bottom && !blocks(grid, tx, ty + 1)) ty++;
  return (ty + 1) * TILE - p.surface;
}
export const covers = (depth: number) => depth >= COVERED;
