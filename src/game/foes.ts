import type { KindOf } from "@/game/elements";
import { T_ONEWAY, T_SOLID, TILE, cellAt, type Feet, type FoeDef, type Grid } from "@/game/levelTypes";
import { HERO_H, HERO_W } from "@/game/player";
import { TIRE_FPS, TIRE_WARN, tirePath, type Step } from "@/game/street/tires";

/**
 * Máquinas de guardia. Su posición depende solo del reloj del nivel, como las chapas, así el juego
 * y el validador ven exactamente lo mismo y siempre se les puede aprender el ritmo.
 */

/** Las que recorren siempre lo mismo. El Dormido tiene su propia lógica en sentinels.ts. */
export type PatrolKind = Exclude<KindOf<"foe">, "sentinel">;

export type Foe = {
  kind: PatrolKind;
  /** Origen del recorrido, en píxeles: el centro del vaivén, o el punto más alto de lo que cae. */
  ox: number;
  oy: number;
  axis: "x" | "y";
  /** Mitad del vaivén, o toda la caída, en píxeles. */
  amp: number;
  /** Ancho, para la prensa. */
  w: number;
  period: number;
  phase: number;
  /** Contorno que recorre el trepador, casilla por casilla. */
  loop: { x: number; y: number; turn: number }[];
  closed: boolean;
  x: number;
  y: number;
  dir: 1 | -1;
  /** Cuartos de vuelta: 0 parado en el piso, 1 en la pared, 2 en el techo. */
  turn: number;
  /** Momento del ciclo, de 0 a 1. */
  k: number;
  /** Segundos que lleva cayendo lo que soltó, o -1 si todavía lo tiene. */
  air: number;
  /** Segundos que tarda en llegar al piso, o en hacer todo su camino. */
  fall: number;
  /** Por dónde rueda, cuadro por cuadro. */
  path: Step[];
};

type Box = { x: number; y: number; w: number; h: number };
type Kind = {
  create: (d: FoeDef, grid: Grid) => Partial<Foe>;
  /** Mueve la máquina. `k` es el momento de su ciclo, de 0 a 1. */
  place: (f: Foe, k: number) => void;
  /** Lo que lastima, o null si ahora no lastima. Un poco menor que el dibujo, a favor del jugador. */
  box: (f: Foe) => Box[];
};

/** Hasta dónde se puede caminar desde una casilla sin caerse ni chocar. */
export function walkSpan(def: Feet, reach: number, grid: Grid): { from: number; to: number } {
  const floor = def.y + 1;
  const fits = (x: number) => {
    const under = cellAt(grid, x, floor);
    return (under === T_SOLID || under === T_ONEWAY) && cellAt(grid, x, def.y) !== T_SOLID;
  };
  let from = def.x;
  let to = def.x;
  while (def.x - from < reach && fits(from - 1)) from--;
  while (to - def.x < reach && fits(to + 1)) to++;
  return { from, to };
}

const MAX_LOOP = 240;

/** Contorno del bloque que toca la casilla, girando siempre para el mismo lado. */
function outline(start: Feet, grid: Grid, flip: boolean): { loop: Foe["loop"]; closed: boolean } {
  const solid = (x: number, y: number) => cellAt(grid, x, y) === T_SOLID;
  const loop: Foe["loop"] = [];
  const s = flip ? -1 : 1;
  let { x, y } = start;
  let [gx, gy] = [0, 1];
  if (!solid(x, y + 1)) [gx, gy] = solid(x, y - 1) ? [0, -1] : solid(x + 1, y) ? [1, 0] : solid(x - 1, y) ? [-1, 0] : [0, 1];
  const first = `${x},${y},${gx},${gy}`;
  for (let i = 0; i < MAX_LOOP; i++) {
    // avanzar es la perpendicular al piso
    const dx = gy * s;
    const dy = -gx * s;
    loop.push({ x: x * TILE + TILE / 2 + gx * (TILE / 2), y: y * TILE + TILE / 2 + gy * (TILE / 2), turn: (Math.round((Math.atan2(gy, gx) - Math.PI / 2) / (Math.PI / 2)) + 4) % 4 });
    if (solid(x + dx, y + dy)) [gx, gy] = [dx, dy];
    else if (solid(x + dx + gx, y + dy + gy)) [x, y] = [x + dx, y + dy];
    else {
      [x, y] = [x + dx + gx, y + dy + gy];
      [gx, gy] = [-dx, -dy];
    }
    if (`${x},${y},${gx},${gy}` === first) return { loop, closed: true };
  }
  return { loop, closed: false };
}

const REST = 0.42, SHAKE = 0.54, SLAM = 0.6, HOLD = 0.74;
/** Cuánto bajó la prensa, de 0 a 1: espera, tiembla, cae de golpe, se queda y sube despacio. */
function pressAt(k: number) {
  if (k < SHAKE) return 0;
  if (k < SLAM) return ((k - SHAKE) / (SLAM - SHAKE)) ** 2;
  if (k < HOLD) return 1;
  return 1 - (k - HOLD) / (1 - HOLD);
}
export const isWarning = (f: Foe) => f.k > REST && f.k < SHAKE;

/** Lo que cae acelera parejo, y siempre hay un rato para ver cómo se suelta. */
const GRAVITY = 420;
const LOAD_TIME = 0.8;
/** Debajo de quien lo suelta. */
export const HATCH = 9;
export const CARGO_WARN = 0.35;

const KINDS: Record<PatrolKind, Kind> = {
  drone: {
    create: (d) => ({ ox: d.x * TILE + TILE / 2, oy: d.y * TILE + TILE / 2, axis: d.axis ?? "x", amp: (d.amp ?? 4) * TILE }),
    place: (f, k) => {
      const v = Math.sin(k * Math.PI * 2);
      f.x = f.ox + (f.axis === "x" ? v * f.amp : 0);
      f.y = f.oy + (f.axis === "y" ? v * f.amp : 0);
      f.dir = Math.cos(k * Math.PI * 2) >= 0 ? 1 : -1;
    },
    box: (f) => [{ x: f.x - 4, y: f.y - 2, w: 8, h: 5 }],
  },
  guard: {
    create: (d, grid) => {
      const span = walkSpan(d, d.amp ?? 4, grid);
      return { ox: ((span.from + span.to + 1) / 2) * TILE, oy: (d.y + 1) * TILE, amp: ((span.to - span.from) / 2) * TILE };
    },
    // va a velocidad pareja y frena en las puntas
    place: (f, k) => {
      f.x = f.ox + Math.max(-1, Math.min(1, (Math.asin(Math.sin(k * Math.PI * 2)) / (Math.PI / 2)) * 1.12)) * f.amp;
      f.y = f.oy;
      f.dir = Math.cos(k * Math.PI * 2) >= 0 ? 1 : -1;
    },
    box: (f) => [{ x: f.x - 3, y: f.y - 9, w: 7, h: 8 }],
  },
  crawler: {
    create: (d, grid) => ({ ...outline(d, grid, d.flip === true), dir: d.flip ? -1 : 1 }),
    place: (f, k) => {
      const n = f.loop.length;
      const u = f.closed ? k * n : Math.abs(((k * 2 + 1) % 2) - 1) * (n - 1);
      const a = f.loop[Math.floor(u) % n];
      const b = f.closed ? f.loop[(Math.floor(u) + 1) % n] : f.loop[Math.min(n - 1, Math.floor(u) + 1)];
      const v = u - Math.floor(u);
      f.x = a.x + (b.x - a.x) * v;
      f.y = a.y + (b.y - a.y) * v;
      f.turn = v < 0.5 ? a.turn : b.turn;
    },
    box: (f) => {
      const [nx, ny] = [[0, -1], [1, 0], [0, 1], [-1, 0]][f.turn];
      return [{ x: f.x + nx * 4 - 3, y: f.y + ny * 4 - 3, w: 6, h: 6 }];
    },
  },
  press: {
    create: (d, grid) => {
      // baja hasta el primer piso o hasta donde se le pida
      let n = 0;
      while (n < (d.amp ?? 8) && ![0, (d.w ?? 3) - 1].some((o) => [T_SOLID, T_ONEWAY].includes(cellAt(grid, d.x + o, d.y + 1 + n)))) n++;
      return { ox: d.x * TILE, oy: d.y * TILE, w: (d.w ?? 3) * TILE, amp: n * TILE };
    },
    place: (f, k) => {
      f.x = f.ox;
      f.y = f.oy + pressAt(k) * f.amp;
    },
    box: (f) => [{ x: f.x + 1, y: f.oy, w: f.w - 2, h: f.y - f.oy + TILE - 1 }],
  },
  // alguien o algo lo suelta: queda arriba, a la vista, y vuelve a cargar
  debris: {
    create: (d, grid) => {
      let n = 1;
      while (d.y + n < grid.h && ![T_SOLID, T_ONEWAY].includes(cellAt(grid, d.x, d.y + n))) n++;
      // sin piso, sigue hasta salir del nivel
      const amp = d.y + n < grid.h ? n * TILE - HATCH - 4 : (n + 3) * TILE;
      const fall = Math.sqrt((2 * amp) / GRAVITY);
      return { ox: d.x * TILE + TILE / 2, oy: d.y * TILE, amp, fall, period: Math.max(d.period ?? 2.4, fall + LOAD_TIME) };
    },
    place: (f, k) => {
      const since = k * f.period - (f.period - f.fall);
      f.air = since >= 0 ? since : -1;
      f.x = f.ox;
      f.y = f.oy + HATCH + (f.air < 0 ? 0 : 0.5 * GRAVITY * f.air ** 2);
    },
    box: (f) => [{ x: f.ox - 5, y: f.oy - 3, w: 10, h: 9 }, ...(f.air < 0 ? [] : [{ x: f.x - 4, y: f.y - 3, w: 8, h: 7 }])],
  },
  // espera colgada en su gancho, y rueda; `amp` es lo que recorre, para saber de lejos si importa
  tire: {
    create: (d, grid) => {
      const dir = d.flip ? -1 : 1;
      const path = tirePath(d, dir, d.amp ?? 60, grid);
      const fall = path.length / TIRE_FPS;
      return { ox: path[0].x, oy: path[0].y, dir, path, fall, amp: Math.abs(path[path.length - 1].x - path[0].x), period: Math.max(d.period ?? 5, fall + TIRE_WARN + 0.2) };
    },
    place: (f, k) => {
      const since = k * f.period - (f.period - f.fall);
      f.air = since >= 0 ? since : -1;
      const at = f.path[Math.min(f.path.length - 1, Math.max(0, Math.floor(since * TIRE_FPS)))];
      f.x = at.x;
      f.y = at.y;
    },
    box: (f) => [{ x: f.x - 4, y: f.y - 4, w: 8, h: 8 }],
  },
};

/** Cuánto lleva temblando antes de soltarse, de 0 a 1. */
export const tireWarning = (f: Foe) => (f.air >= 0 ? 0 : Math.max(0, 1 - (f.period - f.fall - f.k * f.period) / TIRE_WARN));

export function createFoes(defs: FoeDef[] | undefined, grid: Grid): Foe[] {
  return (defs ?? []).flatMap((d) => {
    if (d.kind === "sentinel") return [];
    const f: Foe = { kind: d.kind, ox: 0, oy: 0, axis: "x", amp: 0, w: 0, period: d.period ?? 4, phase: d.phase ?? 0, loop: [], closed: true, x: 0, y: 0, dir: 1, turn: 0, k: 0, air: -1, fall: 0, path: [], ...KINDS[d.kind].create(d, grid) };
    return [f];
  });
}

/** Mueve cada máquina al lugar que le toca en el segundo `t`. */
export function placeFoes(foes: Foe[], t: number) {
  for (const f of foes) {
    f.k = (((t / f.period + f.phase) % 1) + 1) % 1;
    KINDS[f.kind].place(f, f.k);
  }
}

export function touchesFoe(foes: Foe[], p: { x: number; y: number }, grow = 0): boolean {
  for (const f of foes) {
    for (const b of KINDS[f.kind].box(f)) {
      const x = b.x - grow;
      const y = b.y - grow;
      if (p.x + 1 < x + b.w + grow * 2 && p.x + HERO_W - 1 > x && p.y + 2 < y + b.h + grow * 2 && p.y + HERO_H - 1 > y) return true;
    }
  }
  return false;
}
