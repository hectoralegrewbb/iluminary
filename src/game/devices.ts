import type { Dir } from "@/game/elements";
import { T_EMPTY, T_SOLID, TILE, cellAt, type DeviceDef, type Grid } from "@/game/levelTypes";
import { HERO_H, HERO_W } from "@/game/player";

/** Aparatos: láseres, compuertas y todo lo que se toca una vez: interruptores, cristales y piezas. Lógica pura, la misma para el juego y el validador. */

export type Laser = { x: number; y: number; dir: Dir; /** Largo del rayo en píxeles. */ len: number; on: number; off: number; phase: number; /** Barre de costado: desde dónde, cuánto y en cuánto tiempo. */ home: { x: number; y: number }; amp: number; period: number };
/** Cómo se activa: tocándolo, con luz fuerte cerca, o juntándolo del piso. */
export type SwitchKind = "switch" | "crystal" | "part";
export type Switch = { kind: SwitchKind; /** Qué pieza es. */ variant: number; x: number; y: number; channel: number; on: boolean; /** Mueve agua: se dibuja como una válvula. */ valve?: boolean; /** Segundos que queda tocado, 0 = para siempre, y los que le quedan. */ hold: number; left: number; /** Ya se tocó alguna vez. */ used: boolean };
/** `slide` va de 0 (cerrada) a 1 (abierta) y solo sirve para el dibujo. */
export type Gate = { tx: number; ty: number; w: number; h: number; channel: number; open: boolean; slide: number };
export type Devices = { lasers: Laser[]; switches: Switch[]; gates: Gate[] };
export type DeviceEvent = { type: "switch" | "gate" | "tick" | "release"; x: number; y: number; kind?: SwitchKind };

/** En los últimos segundos hace tictac. */
const TICKS_FROM = 2.5;
const TICK = 0.5;
/** Titila antes de encenderse, para que siempre haya aviso. */
export const LASER_WARN = 0.4;
const BEAM = 3;
/** Luz fuerte que despierta un cristal. */
const CRYSTAL_LIGHT = 0.3;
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
      const home = { x: d.x * TILE + TILE / 2 - (dx * TILE) / 2, y: d.y * TILE + TILE / 2 - (dy * TILE) / 2 };
      out.lasers.push({ ...home, home, dir, len: n * TILE, on: d.on ?? 1, off: d.off ?? 1.6, phase: d.phase ?? 0, amp: (d.amp ?? 0) * TILE, period: d.period ?? 4 });
    } else if (d.kind !== "gate") out.switches.push({ kind: d.kind, variant: d.variant ?? 0, x: d.x * TILE + TILE / 2, y: (d.y + 1) * TILE, channel, on: false, hold: d.hold ?? 0, left: 0, used: false });
    else out.gates.push({ tx: d.x, ty: d.y + 1 - (d.h ?? 4), w: d.w ?? 1, h: d.h ?? 4, channel, open: false, slide: 0 });
  }
  return out;
}

/** Lleva cada láser que barre a donde está en el segundo `t`. */
export function placeLasers(d: Devices, t: number) {
  for (const l of d.lasers) {
    if (!l.amp) continue;
    const off = Math.sin((t / l.period) * Math.PI * 2) * l.amp;
    if (STEP[l.dir][0]) l.y = l.home.y + off;
    else l.x = l.home.x + off;
  }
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
export function isReady(d: Devices, channel: number) {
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

const inGate = (g: Gate, p: { x: number; y: number }) => p.x < (g.tx + g.w) * TILE && p.x + HERO_W > g.tx * TILE && p.y < (g.ty + g.h) * TILE && p.y + HERO_H > g.ty * TILE;

/**
 * Interruptores que toca el robot. Los que tienen `hold` se sueltan solos: el tiempo corre desde que b10s
 * se aleja. Una compuerta no se cierra con él en el medio.
 */
export function stepDevices(d: Devices, grid: Grid, p: { x: number; y: number }, dt: number, lit: (x: number, y: number) => number = () => 0): DeviceEvent[] {
  const ev: DeviceEvent[] = [];
  for (const g of d.gates) {
    g.slide = Math.max(0, Math.min(1, g.slide + (g.open ? dt : -dt) * 2.5));
    if (g.open && !isReady(d, g.channel) && !inGate(g, p)) applyGates(d, grid);
  }
  for (const s of d.switches) {
    const touching = s.kind === "crystal" ? lit(s.x, s.y - 8) > CRYSTAL_LIGHT : p.x < s.x + 5 && p.x + HERO_W > s.x - 5 && p.y < s.y && p.y + HERO_H > s.y - 12;
    const at = { x: s.x, y: s.y - 8 };
    if (s.on && s.hold > 0) {
      const was = s.left;
      s.left = touching ? s.hold : s.left - dt;
      if (s.left <= 0) {
        s.on = false;
        ev.push({ type: "release", ...at });
      } else if (s.left < TICKS_FROM && Math.floor(was / TICK) !== Math.floor(s.left / TICK)) ev.push({ type: "tick", ...at });
    }
    if (s.on || !touching) continue;
    s.on = s.used = true;
    s.left = s.hold;
    ev.push({ type: "switch", kind: s.kind, ...at });
    if (!isReady(d, s.channel)) continue;
    applyGates(d, grid);
    for (const g of d.gates) if (g.channel === s.channel) ev.push({ type: "gate", x: (g.tx + g.w / 2) * TILE, y: (g.ty + g.h / 2) * TILE });
  }
  return ev;
}

/** El robot vuelve a un farol: lo que se suelta solo, se suelta. Lo demás queda tocado. */
export function resetDevices(d: Devices, grid: Grid) {
  for (const s of d.switches) if (s.hold > 0) {
    s.on = false;
    s.left = 0;
  }
  applyGates(d, grid);
}

/** Lo que falta para que se suelte el que está más cerca de soltarse, de 1 a 0. `null`: no hay ninguno corriendo. */
export function timeLeft(d: Devices): number | null {
  const running = d.switches.filter((s) => s.on && s.hold > 0);
  return running.length ? Math.min(...running.map((s) => s.left / s.hold)) : null;
}

/** ¿Ya se tocó todo lo que había en el nivel? */
export const allSwitched = (d: Devices) => d.switches.length > 0 && d.switches.every((s) => s.on);
