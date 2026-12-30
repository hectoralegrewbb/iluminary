import { T_ONEWAY, T_SOLID, TILE, canGrip, cellAt, type Grid } from "@/game/levelTypes";

/** Física del héroe. No dibuja ni suena: devuelve eventos para que el juego los decore. */

export const HERO_W = 8;
export const HERO_H = 13;

const SPEED = 95;
const ACCEL_G = 1100;
const ACCEL_A = 720;
const FRICTION = 1400;
const G_UP = 700;
const G_FALL = 1150;
const G_APEX = 340;
const JUMP_V = -225;
const DJUMP_V = -198;
const WALL_VX = 118;
const WALL_VY = -212;
const SLIDE_MAX = 34;
const TERMINAL = 320;
const COYOTE = 0.1;
const BUFFER = 0.12;
const DASH_V = 250;
const DASH_T = 0.14;
/** Parte del cuerpo bajo el agua desde la que empieza a pesar: hasta la rodilla se camina normal. */
export const KNEE = 0.5;
/** Con el cuerpo entero bajo el agua: qué parte de la velocidad le queda, hasta cuánto se hunde y cuánto salta. */
const WADE = 0.55;
const SINK = 82;
const WET_JUMP = 0.8;
/** Trepar mojado cuesta un poco más que saltar, y todo pesa un poco más. */
const WET_CLIMB = 0.75;
const WET_G = 1.15;
const WET_DASH = 0.6;
/** La cascada empuja hacia abajo y frena el paso. */
const POUR_G = 1500;
const POUR_WALK = 0.65;
/** Lo rápido que se pierde el empujón de un toldo, y cuánto más si se tira para el otro lado. */
const FLING_FADE = 1.5;
const FLING_BRAKE = 5;
/** Pequeña suspensión en el aire al tocar una recarga de luz. Si estás en pleno estallido, llega al terminarlo. */
export const ORB_LIFT = -70;

export type Platform = { id: string; x: number; y: number; w: number; h: number; dx: number; dy: number };

export type PlayerInput = {
  moveX: number;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
  dashPressed: boolean;
  /** Viento lateral en px/s (empuja aunque no camines). */
  windX?: number;
  /** Corriente de aire que sube. */
  windUp?: boolean;
  /** Parte del cuerpo bajo el agua, 0 a 1. */
  wet?: number;
  /** Está abajo de una cascada. */
  pour?: boolean;
};

export type PhysEvent =
  | { type: "jump" | "djump" | "walljump" | "step" | "slide" | "drop" }
  | { type: "land"; impact: number }
  | { type: "dash"; dx: 1 | -1 };

export type Player = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  wallL: boolean;
  wallR: boolean;
  sliding: boolean;
  coyote: number;
  jumps: number;
  jumpCut: boolean;
  drop: number;
  wallLock: number;
  buffer: number;
  dashReady: boolean;
  dashT: number;
  /** Impulso de una recarga que espera a que termine el estallido. */
  orbLift: boolean;
  dashDx: 1 | -1;
  /** Empuje de costado que le dio un toldo. Se pierde solo, y del todo al apoyarse o al estallar. */
  fling: number;
  rideId: string | null;
  stepT: number;
  slideT: number;
  anim: number;
  airT: number;
};

export function createPlayer(feetX: number, feetY: number): Player {
  return {
    x: feetX - HERO_W / 2,
    y: feetY - HERO_H,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    wallL: false,
    wallR: false,
    sliding: false,
    coyote: 0,
    jumps: 1,
    jumpCut: false,
    drop: 0,
    wallLock: 0,
    buffer: 0,
    dashReady: true,
    dashT: 0,
    orbLift: false,
    dashDx: 1,
    fling: 0,
    rideId: null,
    stepT: 0,
    slideT: 0,
    anim: 0,
    airT: 0,
  };
}

function solidTile(grid: Grid, tx: number, ty: number) {
  return cellAt(grid, tx, ty) === T_SOLID;
}

function rangeTiles(a: number, len: number): [number, number] {
  return [Math.floor(a / TILE), Math.floor((a + len - 0.001) / TILE)];
}

function moveX(p: Player, grid: Grid, dx: number) {
  p.x += dx;
  const [ty0, ty1] = rangeTiles(p.y, HERO_H);
  const [tx0, tx1] = rangeTiles(p.x, HERO_W);
  for (let ty = ty0; ty <= ty1; ty++) {
    if (dx > 0 && solidTile(grid, tx1, ty)) {
      p.x = tx1 * TILE - HERO_W;
      p.vx = 0;
      return;
    }
    if (dx < 0 && solidTile(grid, tx0, ty)) {
      p.x = (tx0 + 1) * TILE;
      p.vx = 0;
      return;
    }
  }
}

function moveY(p: Player, grid: Grid, dy: number, plats: Platform[], events: PhysEvent[]) {
  const prevBottom = p.y + HERO_H;
  p.y += dy;
  const [tx0, tx1] = rangeTiles(p.x, HERO_W);
  if (dy > 0) {
    const bottom = p.y + HERO_H;
    const ty = Math.floor((bottom - 0.001) / TILE);
    for (let tx = tx0; tx <= tx1; tx++) {
      const c = cellAt(grid, tx, ty);
      const top = ty * TILE;
      const oneway = c === T_ONEWAY && p.drop <= 0 && prevBottom <= top + 0.5;
      if (c === T_SOLID || oneway) {
        land(p, top, events);
        return;
      }
    }
    if (p.drop <= 0) {
      for (const pl of plats) {
        const overX = p.x + HERO_W > pl.x + 1 && p.x < pl.x + pl.w - 1;
        if (overX && prevBottom <= pl.y + 0.5 && bottom >= pl.y) {
          land(p, pl.y, events);
          p.rideId = pl.id;
          return;
        }
      }
    }
  } else if (dy < 0) {
    const ty = Math.floor(p.y / TILE);
    for (let tx = tx0; tx <= tx1; tx++) {
      if (solidTile(grid, tx, ty)) {
        p.y = (ty + 1) * TILE;
        p.vy = 0;
        p.jumpCut = false;
        return;
      }
    }
  }
}

function land(p: Player, top: number, events: PhysEvent[]) {
  const impact = p.vy;
  p.y = top - HERO_H;
  p.vy = 0;
  if (!p.grounded && p.airT > 0.06) events.push({ type: "land", impact });
  p.grounded = true;
}

function probeWalls(p: Player, grid: Grid) {
  const [ty0, ty1] = rangeTiles(p.y + 2, HERO_H - 4);
  const lx = Math.floor((p.x - 1) / TILE);
  const rx = Math.floor((p.x + HERO_W) / TILE);
  p.wallL = false;
  p.wallR = false;
  for (let ty = ty0; ty <= ty1; ty++) {
    if (canGrip(grid, lx, ty)) p.wallL = true;
    if (canGrip(grid, rx, ty)) p.wallR = true;
  }
}

function startJump(p: Player, v: number) {
  p.vy = v;
  p.grounded = false;
  p.coyote = 0;
  p.jumpCut = true;
  p.sliding = false;
  p.rideId = null;
}

export function stepPlayer(p: Player, inp: PlayerInput, grid: Grid, plats: Platform[], dt: number): PhysEvent[] {
  const events: PhysEvent[] = [];

  if (p.rideId) {
    const pl = plats.find((item) => item.id === p.rideId);
    if (pl) {
      // lo que lo lleva no lo mete en una pared: el tren sigue por el túnel y b10s se queda afuera
      const { vx } = p;
      moveX(p, grid, pl.dx);
      p.vx = vx;
      p.y += pl.dy;
    } else p.rideId = null;
  }

  const left = inp.moveX < -0.3;
  const right = inp.moveX > 0.3;
  if (inp.jumpPressed) p.buffer = BUFFER;
  const wet = inp.wet ?? 0;
  /** Cuánto pesa el agua, 0 a 1. */
  const heavy = Math.max(0, (wet - KNEE) / (1 - KNEE));
  const lift = heavy > 0 ? WET_JUMP : 1;

  if (p.dashT > 0) {
    p.dashT -= dt;
    p.vx = p.dashDx * DASH_V * (wet >= 1 ? WET_DASH : 1);
    p.vy = 0;
    if (p.dashT <= 0) {
      p.vx = p.dashDx * SPEED;
      if (p.orbLift) p.vy = Math.min(p.vy, ORB_LIFT);
      p.orbLift = false;
    }
  } else {
    const accel = p.grounded ? ACCEL_G : ACCEL_A;
    if (left && !right) p.vx -= accel * dt;
    else if (right && !left) p.vx += accel * dt;
    else if (p.grounded) {
      const f = FRICTION * dt;
      p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
    } else p.vx *= Math.exp(-1.2 * dt);
    const top = SPEED * (1 - heavy * (1 - WADE)) * (inp.pour ? POUR_WALK : 1);
    p.vx = Math.max(-top, Math.min(top, p.vx));

    if (p.wallLock > 0) p.wallLock -= dt;
    if (inp.pour) p.wallL = p.wallR = false;
    p.sliding = p.wallLock <= 0 && !p.grounded && p.vy > 0 && ((left && p.wallL) || (right && p.wallR));

    let g = p.vy < 0 ? G_UP : G_FALL;
    if (!p.grounded && Math.abs(p.vy) < 45 && inp.jump) g = G_APEX;
    if (p.sliding) g = 500;
    p.vy = Math.min(TERMINAL, p.vy + g * (1 + (WET_G - 1) * heavy) * dt);
    if (p.sliding && p.vy > SLIDE_MAX) p.vy = SLIDE_MAX;
    if (inp.pour) p.vy = Math.min(TERMINAL, p.vy + POUR_G * dt);
    // el agua frena de a poco lo que cae de golpe
    const sink = TERMINAL + (SINK - TERMINAL) * heavy;
    if (heavy > 0 && p.vy > sink) p.vy = Math.max(sink, p.vy * Math.exp(-14 * dt));
    if (inp.windUp) {
      p.vy = Math.max(-150, p.vy - 1900 * dt);
      p.jumps = Math.max(p.jumps, 1);
    }
    if (!inp.jump && p.jumpCut && p.vy < 0) {
      p.vy *= 0.45;
      p.jumpCut = false;
    }

    const canGround = (p.grounded || p.coyote > 0) && p.drop <= 0;
    let used = false;
    if (inp.down && p.grounded && inp.jumpPressed && !p.rideId) {
      p.drop = 0.2;
      p.grounded = false;
      p.coyote = 0;
      p.y += 2;
      used = true;
      events.push({ type: "drop" });
    } else if (canGround && p.buffer > 0) {
      startJump(p, JUMP_V * lift);
      used = true;
      events.push({ type: "jump" });
    } else if ((p.sliding || (!p.grounded && (p.wallL || p.wallR) && p.vy > -40)) && p.buffer > 0) {
      const dir: 1 | -1 = p.wallL && !p.wallR ? 1 : p.wallR && !p.wallL ? -1 : p.facing === 1 ? -1 : 1;
      p.vx = dir * WALL_VX;
      startJump(p, WALL_VY * (heavy > 0 ? WET_CLIMB : 1));
      p.facing = dir;
      p.jumps = 1;
      p.wallLock = 0.13;
      used = true;
      events.push({ type: "walljump" });
    } else if (inp.jumpPressed && !p.grounded && p.coyote <= 0 && p.jumps > 0) {
      p.jumps -= 1;
      startJump(p, DJUMP_V * lift);
      used = true;
      events.push({ type: "djump" });
    }
    p.buffer = used ? 0 : Math.max(0, p.buffer - dt);

    if (inp.dashPressed && !p.grounded && p.dashReady) {
      // siempre derecho hacia un costado; agarrado a una pared, se despega de ella
      const away = p.sliding ? (p.wallL ? 1 : -1) : 0;
      const dx = away || (left && !right ? -1 : right && !left ? 1 : p.facing);
      p.dashDx = dx;
      p.dashT = DASH_T;
      p.dashReady = false;
      p.jumpCut = false;
      p.sliding = false;
      p.rideId = null;
      p.facing = dx;
      events.push({ type: "dash", dx });
    }
  }

  if (left && !right && p.dashT <= 0) p.facing = -1;
  else if (right && !left && p.dashT <= 0) p.facing = 1;
  if (p.drop > 0) p.drop -= dt;

  const wasGrounded = p.grounded;
  p.grounded = false;
  const keepRide = p.rideId;
  p.rideId = null;

  const dxTotal = p.vx * dt + (inp.windX ?? 0) * dt + p.fling * dt;
  const xs = Math.max(1, Math.ceil(Math.abs(dxTotal) / 3));
  for (let i = 0; i < xs; i++) moveX(p, grid, dxTotal / xs);
  probeWalls(p, grid);

  const ys = Math.max(1, Math.ceil(Math.abs(p.vy * dt) / 3));
  for (let i = 0; i < ys; i++) {
    moveY(p, grid, (p.vy * dt) / ys, plats, events);
    if (p.grounded) break;
  }
  if (!p.grounded && p.vy >= 0 && keepRide) {
    const pl = plats.find((item) => item.id === keepRide);
    if (pl && p.x + HERO_W > pl.x && p.x < pl.x + pl.w && Math.abs(p.y + HERO_H - pl.y) < 2) {
      p.y = pl.y - HERO_H;
      p.grounded = true;
      p.rideId = pl.id;
    }
  }
  if (!p.grounded && wasGrounded && p.vy >= 0 && p.dashT <= 0) {
    // Pegado al piso al bajar pendientes de 1 px: revisa justo debajo.
    const [tx0, tx1] = rangeTiles(p.x, HERO_W);
    const ty = Math.floor((p.y + HERO_H + 1) / TILE);
    for (let tx = tx0; tx <= tx1; tx++) {
      if (solidTile(grid, tx, ty) && ty * TILE - (p.y + HERO_H) < 1.5) {
        p.y = ty * TILE - HERO_H;
        p.grounded = true;
      }
    }
  }

  if (p.fling) {
    const against = (left && p.fling > 0) || (right && p.fling < 0);
    p.fling *= Math.exp(-(against ? FLING_BRAKE : FLING_FADE) * dt);
    if (p.grounded || p.dashT > 0 || p.wallL || p.wallR || Math.abs(p.fling) < 4) p.fling = 0;
  }

  if (p.grounded) {
    p.coyote = COYOTE;
    p.jumps = 1;
    p.dashReady = true;
    p.airT = 0;
  } else {
    p.coyote = Math.max(0, p.coyote - dt);
    p.airT += dt;
  }
  if (p.sliding) p.dashReady = true;

  if (p.grounded && Math.abs(p.vx) > 20) {
    p.stepT -= dt;
    if (p.stepT <= 0) {
      p.stepT = 0.16;
      events.push({ type: "step" });
    }
    p.anim += dt * (8 + Math.abs(p.vx) / 14);
  } else p.anim += dt * 3;

  if (p.sliding) {
    p.slideT -= dt;
    if (p.slideT <= 0) {
      p.slideT = 0.09;
      events.push({ type: "slide" });
    }
  }
  return events;
}

export function heroRect(p: Player) {
  return { x: p.x, y: p.y, w: HERO_W, h: HERO_H };
}

export const HERO_SPEED = SPEED;
