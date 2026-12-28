import { T_EMPTY, T_SOLID, TILE, type Grid, type LevelDef } from "@/game/levelTypes";
import { HERO_H, HERO_W, ORB_LIFT, type Player } from "@/game/player";

/**
 * Elementos del mapa que alteran las mecánicas. Lógica pura (sin dibujo) para que el juego
 * y el validador de niveles usen exactamente las mismas reglas.
 */

export type Spring = { x: number; y: number; squash: number };
export type Orb = { x: number; y: number; cool: number };
export type Crumble = { tx: number; ty: number; state: 0 | 1 | 2; t: number };
export type Curtain = { tx: number; ty: number; open: number };

export type Gadgets = {
  springs: Spring[];
  orbs: Orb[];
  crumbles: Crumble[];
  curtains: Curtain[];
  /** Viento por celda: 0 nada, 1 arriba, 2 izquierda, 3 derecha. */
  wind: Uint8Array;
  /** Cinta por celda: 0 nada, 1 izquierda, 2 derecha. */
  belt: Uint8Array;
  /** El viento de costado, dado vuelta por la veleta: 1 como está puesto, -1 al revés, 0 en calma. */
  turn: 1 | 0 | -1;
  w: number;
};

export type GadgetEvent =
  | { type: "spring" | "orb" | "crumbleShake" | "crumbleFall" | "crumbleBack" | "curtainOpen"; x: number; y: number };

const SPRING_V = -345;
const ORB_COOL = 2.5;
const ORB_REACH = 13;
const CRUMBLE_SHAKE = 0.42;
const CRUMBLE_GONE = 2.6;
const CURTAIN_HOLD = 0.7;
export const WIND_SIDE = 70;
export const BELT_SPEED = 55;

export function createGadgets(def: LevelDef): Gadgets {
  const wind = new Uint8Array(def.w * def.h);
  for (const r of def.winds ?? []) {
    const v = r.dir === "up" ? 1 : r.dir === "left" ? 2 : 3;
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) wind[y * def.w + x] = v;
  }
  const belt = new Uint8Array(def.w * def.h);
  for (const r of def.belts ?? []) for (let x = r.x; x < r.x + r.w; x++) belt[r.y * def.w + x] = r.dir === "left" ? 1 : 2;
  const tiles = (list: { x: number; y: number; w: number; h: number }[]) => {
    const out: { tx: number; ty: number }[] = [];
    for (const r of list) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) out.push({ tx: x, ty: y });
    return out;
  };
  return {
    springs: (def.springs ?? []).map((s) => ({ x: s.x * TILE, y: s.y * TILE, squash: 0 })),
    orbs: (def.orbs ?? []).map((o) => ({ x: o.x * TILE + TILE / 2, y: o.y * TILE + TILE / 2, cool: 0 })),
    crumbles: tiles(def.crumbles ?? []).map((c) => ({ ...c, state: 0, t: 0 })),
    curtains: tiles(def.curtains ?? []).map((c) => ({ ...c, open: 0 })),
    wind,
    belt,
    turn: 1,
    w: def.w,
  };
}

/** Lo que empuja al robot este cuadro: el viento de la celda de su centro y la cinta que pisa. */
export function windFor(g: Gadgets, grid: Grid, p: Player): { windX: number; windUp: boolean } {
  const tx = Math.floor((p.x + HERO_W / 2) / TILE);
  const ty = Math.floor((p.y + HERO_H / 2) / TILE);
  if (tx < 0 || ty < 0 || tx >= grid.w || ty >= grid.h) return { windX: 0, windUp: false };
  const v = g.wind[ty * g.w + tx];
  const under = p.grounded && !p.rideId ? g.belt[Math.floor((p.y + HERO_H + 1) / TILE) * g.w + tx] : 0;
  const carry = under === 1 ? -BELT_SPEED : under === 2 ? BELT_SPEED : 0;
  return { windX: (v === 2 ? -WIND_SIDE : v === 3 ? WIND_SIDE : 0) * g.turn + carry, windUp: v === 1 };
}

function overlapsTile(p: Player, tx: number, ty: number) {
  return p.x < (tx + 1) * TILE && p.x + HERO_W > tx * TILE && p.y < (ty + 1) * TILE && p.y + HERO_H > ty * TILE;
}

/**
 * Resuelve resortes, recargas, losas y cortinas después de mover al robot.
 * `lit(x, y)` devuelve cuánta luz viva hay en ese punto (0 a 1).
 */
export function stepGadgets(g: Gadgets, grid: Grid, p: Player, dt: number, lit: (x: number, y: number) => number, alive: boolean): GadgetEvent[] {
  const ev: GadgetEvent[] = [];
  const feet = p.y + HERO_H;
  for (const s of g.springs) {
    s.squash = Math.max(0, s.squash - dt * 4);
    if (!alive) continue;
    // Si el pie toca el resorte, aunque sea un píxel, salta: nada de quedarse parado en el borde.
    const overX = p.x + HERO_W > s.x && p.x < s.x + TILE;
    if (overX && p.vy >= 0 && feet >= s.y + 3 && feet <= s.y + TILE + 1) {
      p.y = s.y + 4 - HERO_H;
      p.vy = SPRING_V;
      p.grounded = false;
      p.coyote = 0;
      p.jumpCut = false;
      p.jumps = 1;
      p.dashReady = true;
      p.dashT = 0;
      p.rideId = null;
      s.squash = 1;
      ev.push({ type: "spring", x: s.x + TILE / 2, y: s.y + 6 });
    }
  }
  for (const o of g.orbs) {
    if (o.cool > 0) {
      o.cool -= dt;
      continue;
    }
    if (!alive) continue;
    const dx = p.x + HERO_W / 2 - o.x;
    const dy = p.y + HERO_H / 2 - o.y;
    if (dx * dx + dy * dy < ORB_REACH * ORB_REACH && (!p.dashReady || p.jumps === 0)) {
      p.dashReady = true;
      p.jumps = 1;
      if (p.dashT > 0) p.orbLift = true;
      else p.vy = Math.min(p.vy, ORB_LIFT);
      p.jumpCut = false;
      o.cool = ORB_COOL;
      ev.push({ type: "orb", x: o.x, y: o.y });
    }
  }
  const standRow = Math.floor((feet + 0.5) / TILE);
  const c0 = Math.floor(p.x / TILE);
  const c1 = Math.floor((p.x + HERO_W - 0.01) / TILE);
  for (const c of g.crumbles) {
    if (c.state === 0) {
      if (alive && p.grounded && c.ty === standRow && c.tx >= c0 && c.tx <= c1) {
        c.state = 1;
        c.t = CRUMBLE_SHAKE;
        ev.push({ type: "crumbleShake", x: c.tx * TILE + 4, y: c.ty * TILE });
      }
    } else if (c.state === 1) {
      c.t -= dt;
      if (c.t <= 0) {
        c.state = 2;
        c.t = CRUMBLE_GONE;
        grid.cells[c.ty * grid.w + c.tx] = T_EMPTY;
        ev.push({ type: "crumbleFall", x: c.tx * TILE + 4, y: c.ty * TILE + 4 });
      }
    } else {
      c.t -= dt;
      if (c.t <= 0 && !overlapsTile(p, c.tx, c.ty)) {
        c.state = 0;
        grid.cells[c.ty * grid.w + c.tx] = T_SOLID;
        ev.push({ type: "crumbleBack", x: c.tx * TILE + 4, y: c.ty * TILE + 4 });
      }
    }
  }
  for (const c of g.curtains) {
    const i = c.ty * grid.w + c.tx;
    if (lit(c.tx * TILE + 4, c.ty * TILE + 4) > 0.35) {
      if (c.open <= 0) ev.push({ type: "curtainOpen", x: c.tx * TILE + 4, y: c.ty * TILE + 4 });
      c.open = CURTAIN_HOLD;
      grid.cells[i] = T_EMPTY;
    } else if (c.open > 0) {
      c.open -= dt;
      if (c.open <= 0 && overlapsTile(p, c.tx, c.ty)) c.open = 0.05;
      else if (c.open <= 0) grid.cells[i] = T_SOLID;
    }
  }
  return ev;
}

/** Reinicia losas y recargas cuando el robot vuelve a un farol. */
export function resetGadgets(g: Gadgets, grid: Grid) {
  for (const c of g.crumbles) {
    c.state = 0;
    grid.cells[c.ty * grid.w + c.tx] = T_SOLID;
  }
  for (const o of g.orbs) o.cool = 0;
}
