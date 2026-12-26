import type { Dir } from "@/game/elements";
import { T_EMPTY, T_SOLID, TILE, cellAt, type DeviceDef, type Grid } from "@/game/levelTypes";
import { HERO_H, HERO_W } from "@/game/player";

/** Aparatos: láseres, interruptores y compuertas. Lógica pura, la misma para el juego y el validador. */

export type Laser = { x: number; y: number; dir: Dir; /** Largo del rayo en píxeles. */ len: number; on: number; off: number; phase: number };
export type Switch = { x: number; y: number; channel: number; on: boolean; /** Mueve agua: se dibuja como una válvula. */ valve?: boolean };
/** `slide` va de 0 (cerrada) a 1 (abierta) y solo sirve para el dibujo. */
export type Gate = { tx: number; ty: number; w: number; h: number; channel: number; open: boolean; slide: number };
export type Devices = { lasers: Laser[]; switches: Switch[]; gates: Gate[] };
export type DeviceEvent = { type: "switch" | "gate"; x: number; y: number };

/** Titila antes de encenderse, para que siempre haya aviso. */
export const LASER_WARN = 0.4;
const BEAM = 3;
const STEP: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export function createDevices(defs: DeviceDef[] | undefined, still: Grid): Devices {
  const out: Devices = { lasers: [], switches: [], gates: [] };
  for (const d of defs ?? []) {
    const channel = d.channel ?? 1;
    if (d.kind === "laser") {
      const dir = d.dir ?? "down";
      const [dx, dy] = STEP[dir];
      let n = 0;
      while (n < 60 && d.y + dy * n < still.h && cellAt(still, d.x + dx * n, d.y + dy * n) !== T_SOLID) n++;
      out.lasers.push({ x: d.x * TILE + TILE / 2 - (dx * TILE) / 2, y: d.y * TILE + TILE / 2 - (dy * TILE) / 2, dir, len: n * TILE, on: d.on ?? 1, off: d.off ?? 1.6, phase: d.phase ?? 0 });
    } else if (d.kind === "switch") out.switches.push({ x: d.x * TILE + TILE / 2, y: (d.y + 1) * TILE, channel, on: false });
    else out.gates.push({ tx: d.x, ty: d.y + 1 - (d.h ?? 4), w: d.w ?? 1, h: d.h ?? 4, channel, open: false, slide: 0 });
  }
  return out;
}

export function laserState(l: Laser, t: number): "on" | "warn" | "off" {
  if (l.off <= 0) return "on";
  const cycle = l.on + l.off;
  const k = (((t + l.phase * cycle) % cycle) + cycle) % cycle;
  if (k >= l.off) return "on";
  return k >= l.off - LASER_WARN ? "warn" : "off";
}

export function laserRect(l: Laser) {
  const [dx, dy] = STEP[l.dir];
  const x1 = l.x + dx * l.len;
  const y1 = l.y + dy * l.len;
  return { x: Math.min(l.x, x1) - (dx ? 0 : BEAM / 2), y: Math.min(l.y, y1) - (dy ? 0 : BEAM / 2), w: dx ? l.len : BEAM, h: dy ? l.len : BEAM };
}

export function touchesLaser(lasers: Laser[], t: number, p: { x: number; y: number }, grow = 0): boolean {
  for (const l of lasers) {
    if (laserState(l, t) !== "on") continue;
    const r = laserRect(l);
    if (p.x + 1 - grow < r.x + r.w && p.x + HERO_W - 1 + grow > r.x && p.y + 1 - grow < r.y + r.h && p.y + HERO_H - 1 + grow > r.y) return true;
  }
  return false;
}

/** Una compuerta se abre cuando están tocados todos los interruptores de su circuito. */
function isReady(d: Devices, channel: number) {
  const list = d.switches.filter((s) => s.channel === channel);
  return list.length > 0 && list.every((s) => s.on);
}

export function applyGates(d: Devices, grid: Grid) {
  for (const g of d.gates) {
    g.open = isReady(d, g.channel);
    const cell = g.open ? T_EMPTY : T_SOLID;
    for (let y = Math.max(0, g.ty); y < Math.min(grid.h, g.ty + g.h); y++) for (let x = g.tx; x < Math.min(grid.w, g.tx + g.w); x++) grid.cells[y * grid.w + x] = cell;
  }
}

/** Interruptores que toca el robot. Lo abierto queda abierto aunque el robot se reinicie. */
export function stepDevices(d: Devices, grid: Grid, p: { x: number; y: number }, dt: number): DeviceEvent[] {
  const ev: DeviceEvent[] = [];
  for (const g of d.gates) if (g.open && g.slide < 1) g.slide = Math.min(1, g.slide + dt * 2.5);
  for (const s of d.switches) {
    if (s.on || p.x >= s.x + 5 || p.x + HERO_W <= s.x - 5 || p.y >= s.y || p.y + HERO_H <= s.y - 12) continue;
    s.on = true;
    ev.push({ type: "switch", x: s.x, y: s.y - 8 });
    if (!isReady(d, s.channel)) continue;
    applyGates(d, grid);
    for (const g of d.gates) if (g.channel === s.channel) ev.push({ type: "gate", x: (g.tx + g.w / 2) * TILE, y: (g.ty + g.h / 2) * TILE });
  }
  return ev;
}

/** ¿Están tocados todos los interruptores del nivel? Enciende la máquina del cielo. */
export const allSwitched = (d: Devices) => d.switches.length > 0 && d.switches.every((s) => s.on);
