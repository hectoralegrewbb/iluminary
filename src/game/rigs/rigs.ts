import { T_SOLID, TILE, cellAt, type Dir, type Grid, type LevelDef, type RigDef, type ThemeId } from "@/game/levelTypes";
import { HERO_H, HERO_W, type Platform, type Player } from "@/game/player";

/**
 * Lo que todavía mueve gente: trenes que no paran, contrapesos que ceden con el peso y los tubos por donde
 * la ciudad manda el correo. Lógica pura, la misma para el juego y el validador.
 */

/**
 * Pasa de largo y vuelve a empezar. Se viaja en el techo. Depende solo del reloj del nivel.
 * Siempre sale de un túnel y se mete en otro: `x` y `w` son la parte que asoma, que es lo único que se pisa.
 */
export type Train = Platform & {
  /** El tren entero, también lo que va adentro del túnel. */
  at: number;
  long: number;
  /** Las bocas de los túneles, de izquierda a derecha. */
  mouths: [number, number];
  from: number;
  run: number;
  dir: 1 | -1;
  period: number;
  phase: number;
};

/** Baja con b10s arriba. Con pareja, lo que baja uno lo sube el otro; sola, vuelve despacio. */
export type Hoist = {
  a: Platform;
  /** La otra punta de la soga. Arranca abajo. */
  b: Platform | null;
  top: number;
  drop: number;
  /** Segundos en bajar del todo. */
  takes: number;
  /** Cuánto bajó, 0 a 1. */
  load: number;
  look: number;
};

/** Boca de tubo: por una se entra y por la otra se sale disparado. */
export type Chute = { x: number; y: number; out: { x: number; y: number; dir: Dir } };

/** Marca para dónde sopla. `turn` es el viento de ahora; `swing`, hacia dónde apunta la flecha. */
export type Vane = { x: number; y: number; period: number; turn: 1 | 0 | -1; swing: number };

export type Rigs = { trains: Train[]; hoists: Hoist[]; chutes: Chute[]; vanes: Vane[] };
export type RigEvent = { type: "chute"; x: number; y: number; toX: number; toY: number };

const RETURNS = 0.45;
const MOUTH = 9;
const SHOOT = { side: 175, lift: -150, up: -330, down: 160 };

const plate = (id: string, x: number, y: number, w: number): Platform => ({ id, x, y, w, h: 4, dx: 0, dy: 0 });

/** Alto de cada coche, en píxeles. */
export const CAR_TALL: Record<ThemeId, number> = { ruins: 14, subway: 32, sewer: 14, avenue: 28, office: 14, roof: 14, city: 12, forest: 12 };

/**
 * Los túneles de un tren: lo macizo más cercano a cada punta de su recorrido o, si no hay, el borde del
 * nivel. Una sala no sabe con cuál se va a unir, y un tren que arranca donde ella termina nacería a la vista.
 */
function findMouths(grid: Grid, row: number, rows: number, w: number, dir: 1 | -1, from: number, to: number): [number, number] | null {
  const hidden = (tx: number) => {
    if (tx < 0 || tx >= grid.w) return true;
    for (let ty = row; ty < row + rows; ty++) if (ty < grid.h && cellAt(grid, tx, ty) !== T_SOLID) return false;
    return true;
  };
  /** Lo macizo más cerca de una punta del tren y, desde ahí, la primera casilla a la vista yendo para adentro del recorrido. */
  const seek = (tx: number, inward: 1 | -1) => {
    let far = 0;
    while (!hidden(tx - far * inward) && !hidden(tx + far * inward)) far++;
    tx += hidden(tx - far * inward) ? -far * inward : far * inward;
    while (hidden(tx)) {
      tx += inward;
      if (inward > 0 ? tx >= grid.w : tx < 0) return null;
    }
    return tx;
  };
  // sale con la trompa y termina de irse con la cola
  const first = seek(dir > 0 ? from + w - 1 : from, dir);
  const last = seek(dir > 0 ? to : to + w - 1, dir > 0 ? -1 : 1);
  if (first === null || last === null || (last - first) * dir < 0) return null;
  return [Math.min(first, last) * TILE, (Math.max(first, last) + 1) * TILE];
}

/** Lo arma de túnel a túnel. Si su recorrido no alcanza lo estira a la misma velocidad: por donde ya pasaba, pasa igual. */
function createTrain(id: string, d: RigDef, def: LevelDef, grid: Grid): Train {
  const [w, amp, dir] = [d.w ?? 6, d.amp ?? 40, d.flip ? (-1 as const) : (1 as const)];
  const [x, long, period, phase] = [d.x * TILE, w * TILE, d.period ?? 6, d.phase ?? 0];
  const mouths = findMouths(grid, d.y, Math.ceil(CAR_TALL[def.theme ?? "ruins"] / TILE), w, dir, d.x, d.x + dir * amp) ?? [-Infinity, Infinity];
  const plain = { ...plate(id, x, d.y * TILE, long), at: x, long, dir, mouths };
  if (!Number.isFinite(mouths[0])) return { ...plain, from: x, run: amp * TILE, period, phase };
  const [enter, leave] = dir > 0 ? [mouths[0] - long, mouths[1]] : [mouths[1], mouths[0] - long];
  const from = dir > 0 ? Math.min(x, enter) : Math.max(x, enter);
  const run = Math.max(amp * TILE, (leave - from) * dir);
  return { ...plain, from, run, period: (period * run) / (amp * TILE), phase: ((x - from) * dir + amp * TILE * phase) / run };
}

export function createRigs(def: LevelDef, grid: Grid): Rigs {
  const r: Rigs = { trains: [], hoists: [], chutes: [], vanes: [] };
  const list = def.rigs ?? [];
  for (const d of list) {
    const [x, y, w] = [d.x * TILE, d.y * TILE, (d.w ?? 6) * TILE];
    if (d.kind === "train") r.trains.push(createTrain(`v${r.trains.length}`, d, def, grid));
    if (d.kind === "hoist") {
      const drop = (d.amp ?? 5) * TILE;
      const n = r.hoists.length;
      r.hoists.push({ a: plate(`k${n}`, x, y, w), b: d.to ? plate(`k${n}b`, x + d.to * TILE * (d.flip ? -1 : 1), y + drop, w) : null, top: y, drop, takes: d.period ?? 1.6, load: 0, look: d.variant ?? 0 });
    }
    if (d.kind === "vane") r.vanes.push({ x: x + TILE / 2, y: y + TILE, period: d.period ?? 3, turn: 1, swing: 1 });
    if (d.kind === "chute" && !d.variant) {
      const out = list.find((o) => o.kind === "chute" && o.variant === 1 && (o.channel ?? 1) === (d.channel ?? 1));
      if (out) r.chutes.push({ x: x + TILE / 2, y: y + TILE / 2, out: { x: out.x * TILE + TILE / 2, y: out.y * TILE + TILE / 2, dir: out.dir ?? "up" } });
    }
  }
  settleRigs(r, 0);
  return r;
}

function put(p: Platform, x: number, y: number) {
  p.dx = x - p.x;
  p.dy = y - p.y;
  p.x = x;
  p.y = y;
}

/** Entre un lado y el otro, el aire se queda quieto. */
const CALM = 0.7;
function settleVane(v: Vane, t: number) {
  const at = (((t / v.period) % 2) + 2) % 2;
  const side = at < 1 ? 1 : -1;
  const left = (1 - (at % 1)) * v.period;
  v.turn = left < CALM ? 0 : side;
  // la flecha empieza a girar antes de que cambie
  v.swing = left < CALM ? side * (left / CALM) * 2 - side : side;
}

/** Pone todo como está en el segundo `t`, con los contrapesos en su `load`. */
export function settleRigs(r: Rigs, t: number) {
  for (const v of r.vanes) settleVane(v, t);
  for (const v of r.trains) {
    const k = (((t / v.period + v.phase) % 1) + 1) % 1;
    const at = v.from + v.dir * v.run * k;
    // arrastra lo que avanza el tren, aunque se vea solo una parte. Al volver a empezar no arrastra a nadie
    v.dx = Math.abs(at - v.at) > v.run / 2 ? 0 : at - v.at;
    v.at = at;
    v.x = Math.max(at, v.mouths[0]);
    v.w = Math.max(0, Math.min(at + v.long, v.mouths[1]) - v.x);
  }
  for (const h of r.hoists) {
    put(h.a, h.a.x, h.top + h.drop * h.load);
    if (h.b) put(h.b, h.b.x, h.top + h.drop * (1 - h.load));
  }
}

export function stepRigs(r: Rigs, rideId: string | null | undefined, t: number, dt: number) {
  for (const h of r.hoists) {
    const v = dt / h.takes;
    if (rideId && rideId === h.a.id) h.load = Math.min(1, h.load + v);
    else if (rideId && rideId === h.b?.id) h.load = Math.max(0, h.load - v);
    else if (!h.b) h.load = Math.max(0, h.load - v * RETURNS);
  }
  settleRigs(r, t);
}

export function resetRigs(r: Rigs, t: number) {
  for (const h of r.hoists) h.load = 0;
  settleRigs(r, t);
}

/** Lo traga una boca y lo escupe por la otra, con el salto y el estallido de vuelta. */
export function stepChutes(r: Rigs, p: Player): RigEvent | null {
  const [cx, cy] = [p.x + HERO_W / 2, p.y + HERO_H / 2];
  for (const c of r.chutes) {
    if (Math.abs(cx - c.x) > MOUTH || Math.abs(cy - c.y) > MOUTH) continue;
    const { x, y, dir } = c.out;
    p.x = x - HERO_W / 2;
    p.y = y - HERO_H / 2;
    const side = dir === "left" ? -1 : dir === "right" ? 1 : 0;
    p.vx = 0;
    p.vy = side ? SHOOT.lift : dir === "up" ? SHOOT.up : SHOOT.down;
    p.fling = side * SHOOT.side;
    if (side) p.facing = side as 1 | -1;
    Object.assign(p, { grounded: false, coyote: 0, jumpCut: false, jumps: 1, dashReady: true, dashT: 0, rideId: null });
    return { type: "chute", x: c.x, y: c.y, toX: x, toY: y };
  }
  return null;
}

export const rigPlatforms = (r: Rigs): Platform[] => [...r.trains.filter((v) => v.w > 0), ...r.hoists.flatMap((h) => (h.b ? [h.a, h.b] : [h.a]))];
