import { isReady, type Devices } from "@/game/devices";
import { TILE, type LevelDef } from "@/game/levelTypes";
import { HERO_H, HERO_W, type Platform, type Player } from "@/game/player";

/**
 * Lo que la avenida todavía sabe hacer: sendas que un semáforo proyecta en el aire y toldos que devuelven
 * lo que les cae. Lógica pura, la misma para el juego y el validador.
 */

/** Senda peatonal: se pisa mientras el semáforo muestra al caminante. Depende solo del reloj del nivel. */
export type Crossing = Platform & {
  on: number;
  off: number;
  phase: number;
  /** Solo anda con el circuito tocado (0 = anda sola). */
  channel: number;
  /** Tiene corriente. */
  live: boolean;
  /** Se puede pisar. */
  open: boolean;
  /** Segundos que faltan para que cambie. */
  left: number;
};

/** Toldo: `dir` es para dónde baja la tela, y para dónde te tira. */
export type Awning = { x: number; y: number; w: number; dir: 1 | -1; /** Cuánto cedió con el golpe, 0 a 1. */ dip: number; hitX: number };

export type Street = { crossings: Crossing[]; awnings: Awning[] };
export type StreetEvent = { type: "awning" | "crossingOff"; x: number; y: number; dir: 1 | -1 };

/** Avisa titilando este rato antes de apagarse. */
export const CROSSING_WARN = 0.6;
/** Más que un salto, menos que un resorte. */
const AWNING_V = -285;
/** Lo que empuja de costado; se va perdiendo en el aire (player.ts). */
const AWNING_FLING = 120;
/** Cuánto baja la tela de una punta a la otra, en píxeles. */
export const AWNING_DROP = 7;

export function createStreet(def: LevelDef): Street {
  const crossings: Crossing[] = [];
  const awnings: Awning[] = [];
  for (const d of def.streets ?? []) {
    if (d.kind === "crossing") crossings.push({ id: `z${crossings.length}`, x: d.x * TILE, y: d.y * TILE, w: (d.w ?? 6) * TILE, h: 4, dx: 0, dy: 0, on: d.on ?? 2, off: d.off ?? 1.4, phase: d.phase ?? 0, channel: d.channel ?? 0, live: !d.channel, open: true, left: 0 });
    else awnings.push({ x: d.x * TILE, y: d.y * TILE, w: (d.w ?? 5) * TILE, dir: d.flip ? -1 : 1, dip: 0, hitX: 0 });
  }
  const street = { crossings, awnings };
  placeCrossings(street, 0);
  return street;
}

/** Pone cada senda como está en el segundo `t`. */
export function placeCrossings(s: Street, t: number, d?: Devices) {
  for (const c of s.crossings) {
    const cycle = c.on + c.off;
    const at = ((((t / cycle + c.phase) % 1) + 1) % 1) * cycle;
    c.live = !c.channel || (!!d && isReady(d, c.channel));
    c.open = c.live && at < c.on;
    c.left = c.open ? (c.off ? c.on - at : cycle) : c.live ? cycle - at : cycle;
  }
}

/** Alto de la tela en la columna `x`, en píxeles del nivel. */
export const awningTop = (a: Awning, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a.x) / a.w));
  return a.y + 1 + AWNING_DROP * (a.dir > 0 ? k : 1 - k);
};

/** Rebota al que cae encima y lo tira para el lado en que baja la tela. */
export function stepAwnings(s: Street, p: Player, dt: number): StreetEvent[] {
  const ev: StreetEvent[] = [];
  const mid = p.x + HERO_W / 2;
  const feet = p.y + HERO_H;
  for (const a of s.awnings) {
    a.dip = Math.max(0, a.dip - dt * 3);
    if (p.vy <= 0 || p.grounded || p.x + HERO_W <= a.x || p.x >= a.x + a.w) continue;
    const top = awningTop(a, mid);
    // solo desde arriba: lo que se movió en este cuadro tiene que haber cruzado la tela
    if (feet < top || feet - p.vy * dt > top + 5) continue;
    p.y = top - HERO_H;
    p.vy = AWNING_V;
    p.fling = a.dir * AWNING_FLING;
    p.facing = a.dir;
    Object.assign(p, { coyote: 0, jumpCut: false, jumps: 1, dashReady: true, dashT: 0, rideId: null });
    a.dip = 1;
    a.hitX = mid;
    ev.push({ type: "awning", x: mid, y: top, dir: a.dir });
  }
  return ev;
}

export const openCrossings = (s: Street): Platform[] => s.crossings.filter((c) => c.open);
